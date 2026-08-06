// ----------------------------------------------------
// ELEMENTOS E ESTADO GLOBAL DO SISTEMA
// ----------------------------------------------------

const streamsContainer = document.querySelector(".streams-container"); //Container onde todas streams serão renderizadas dinamicamente

const drone = new ScaleDrone("yiS12Ts5RdNhebyM"); //Token ScaleDrone, intencionalmente publico para identificar a conexão

const roomName = "observable-sala-" + salaId;//Nome da sala baseado no id real vindo do banco

let room = null; //Sala ScaleDrone ativa, inicialmente como nula

const peers = {}; //Agora cada usuário terá sua própria RTCPeerConnection, armazenada como objeto dentro da constante peers
const peerNicks = {}; //Para salvar os nicks que os usuarios criarem na entrada da sala
let roomMembers = []; //Váriável para guardar membros ativos e inativos

//Stream local do próprio usuário
//A câmera/microfone será capturada apenas UMA vez e reutilizada em todas peerconnections, ou seja em todas as conexões que estabelecer na sala
let localStream = null;

//OBJETO PARA CONFGURAR MÉTODOS DE CONEXÃO ENTRE OS PEERS NA INTERNET
//ICE = Interactive Connectivity Establishment, esse é o sistema que o WebRTC usa para encontrar a melhor conexão P2P possível
const iceConfig = { //Criamos a constante de configuração
  iceServers: [ //Aqui chamamos um array onde terá a lista de servidores ICE, que irão descobrir IP, atravessar NAT, encontrar rotas e etc
    { //STUN = Session Traversal Utilities for NAT
      urls: "stun:stun.l.google.com:19302" //Aqui chamamos um servidor STUN do google, auxiliando a descobrir o IP público do peer na intenet
      /*SENDO O FLUXO:
      conversa com servidor STUN;
      descobre IP público;
      gera ICE candidates;
      envia candidates pro outro peer;
      outro peer testa rotas;
      conexão P2P acontece.
      */
    }
  ]
};

//Função para atualizar no banco, os usuários ativos na sala
async function atualizarUsersOnline(totalOnline){ //Criamos a função sendo assíncrona, por depender de uma resposta do banco

  const { error } = await client //Atualizamos o valor no banco
    .from("salas") //Na coluna de salas
    .update({ //Atualizamos o valor
      users_online: totalOnline, //De users online, pelo members.lenght, salvo na constante totalOnline
      //Onde o last_activity salvará o momento exato onde a sala ficou com 1 usuário ativo
      //E o toISOString() convertendo para o formato do banco
      last_activity: new Date().toISOString() 
    })
    .eq("id", salaId); //Filtrando que seja somente na sala que id dela seja o msm do banco, evitando que o valor se altere em todas as salas

  if(error){ //Caso de erro

    console.error("Erro ao atualizar usuários online:", error); //Exibe a mensagem de erro de atualização no banco e o erro em si

  }

}

//Função para escutar todo tipo de signaling via ScaleDrone, desde offers até candidates

function connectToRoom() { //Criamos uma função global para as signaling

  drone.on("open", async (error) => { //E iniciamos com o drone.on que inicializa a conexão websocket, com open para inicializar, e o error caso falhe

    if (error) { //Em caso de erro
      console.error(error); //Exibe no console o erro especificamente que ocorreu
      return; //E da um return, evitando o prosseguimento do código
    }

    await initLocalStream(); //E aqui executa a função de iniciar stream local

    room = drone.subscribe(roomName); //E o room que antes era null, passa a ter o valor de uma sala atual ativa

    //Todo tipo de mensagem ("data") via ScaleDrone que ocorrer dentro da sala, esse evento irá disparar
    //Tendo como parâmetros o message, que é a mensagem ScaleDrone em si, e o client, que é quem enviou tal mensagem
    room.on("data", async (message, client) => { 

      /*Fazemos uma verificação onde caso a signaling enviada (client.id) tenha vindo de mim (drone.clientID) dá um return, evitando que eu processe
      as minhas próprias mensagens quando forem enviadas*/
      if (client.id === drone.clientId) return; 

      /*Caso o alvo da mensagem (message.target) não seja (!==) para mim (drone.clientID), da um return, isso garante que apenas o peer correto
      receba a signaling que foi enviada para ele, enquanto os outros dão return e ignorem a mensagem*/
      //Evitando a bagunça seria os outros peers receberem diferentes offers e etc, que não são destinandas a eles, chamado roteamento de signaling
      if (message.target !== drone.clientId) return;

      if (message.sdp) { //Verificamos se a mensagem em questão é SDP

        if (message.sdp.type === "offer") { //Caso seja uma offer

          await handleOffer(message); //Irá processar a função que criamos (handleOffer) que é a answer específica

        } else if (message.sdp.type === "answer") { //Mas caso seja uma resposta da offer que tenha sido refeita

          await handleAnswer(message); //Executa a função handleAnswer que também criamos, para processar a answer recebida e finalziar o sdp

        }

      } else if (message.candidate) { //Caso não seja um SDP  e sim um ICE Candidate

        await handleCandidate(message); //Executa a função criada handleCandidate que irá adicionar possíveis caminhos de rede

      }

    });

    //FUNÇÃO PARA MONITORAR ENTRADAS DOS MEMBROS NA SALA

    room.on("members", async (members) => { //Com a sala ativa, criamos a função para verificar as entradas dos membros, com uso do array (members)

      roomMembers = members; //Atrelando os membros ativos e inativos ao objeto members 

      const totalOnline = members.length; //O total de membros armazenado na constante totalOnline

      await atualizarUsersOnline(totalOnline); //E aqui a função que altera a quantidade de membros na sala, e o await que atualiza no banco

      for (const member of members) { //Fazemos uma iteração nos membros para verificar quais estão ativos de fato na sala

        /*Aqui fazemos uma verificação, onde caso o membro a ser verificado na iteração seja eu mesmo, usa o método continue, que irá ignorar tal
        iteração e passar para a próxima, evitando que crie conexão comigo mesmo*/
        if (member.id === drone.clientId) continue;

        if (!peers[member.id]) { //Caso ainda não tenha uma peerconnection estabelecida

          createPeerConnection(member.id); //Caso encontre um membro ativo na sala, cria uma peerconnection p2p com o mesmo através da função criada
        
          await createOffer(member.id); //E assim eviando a offer para o peer em questão
        }
          
      }

    });

    room.on("member_join", (member) => { //Verifica a entrada de algum user na sala

      roomMembers.push(member); //E com isso usamos o push para arrastar o membro que entrou para dentro do array

      atualizarUsersOnline(roomMembers.length); //E assim atualizamos no banco
    });

    //FUNÇÃO PARA CASO MEMBRO DEIXE A SALA

    room.on("member_leave", (member) => { //Caso o usuário saia, feche, desconecte ou perca conexão com a sala

      roomMembers = roomMembers.filter(m => m.id !== member.id); //Aqui recriamos um novo array filtrando o membro removido e removendo-o

       atualizarUsersOnline(roomMembers.length); //E assim atualizamos no banco

      removePeer(member.id); //E excuta a função removePeer, que irá encerrar a peerconnection, remover a stream e o html do peer que deixou a sala

    });

  });

}


// ----------------------------------------------------
// CAPTURA DE MÍDIA LOCAL
// ----------------------------------------------------


//Captura câmera e microfone do usuário
/*A stream local será reutilizada em todas peerconnections evitando múltiplas capturas de câmera/microfone.*/
async function initLocalStream() {

  try { //Tenta-se

    localStream = await navigator.mediaDevices.getUserMedia({ //Solicita acesso as midias de 
      video: true, //video
    });

    createVideoElement(drone.clientId, localStream, true); //Renderiza a própria câmera na tela

  } catch (err) { //Caso a solicitação fracasse, usamos o método catch para capturar o erro

    console.error("Erro ao capturar mídia local:", err); //Exibe no console mensagem e o erro em si

    alert("Não foi possível acessar câmera/microfone."); //E um alert na tela de que não foi possível acessar as midaias
  }

}

// ----------------------------------------------------
// CRIAR ELEMENTO DE VÍDEO
// ----------------------------------------------------


//Função para criar dinamicamente um vídeo na tela para cada peer
//peerID - sendo o id do peer conectado
//stream - sendo o audio e video do peer
//E o isLocal sendo falso, para deixar claro que é um stream remoto de outro user, e não próprio local
function createVideoElement(peerId, stream, isLocal = false) {

  //Usamos um if para verificar se já existe um video com determinado peerID, se houver, da um return para evitar duplicar vídeos do mesmo peer
  if (document.getElementById(`video-${peerId}`)) return;

  //Container principal da stream
  const streamBox = document.createElement("div"); //Aqui criamos um elemento html dinamicamente, no caso uma div
  streamBox.classList.add("stream-box"); //Adicionamos a class stream-box para herdar os estilos css
  streamBox.id = `peer-${peerId}`; //E nesse elemento colocamos um id nele, será "peer e o id em questão"

  //Elemento de vídeo
  const video = document.createElement("video"); //Cria outro elemento HTML, sendo a tag video

  video.id = `video-${peerId}`; //Que irá herdar o id do peer
  video.srcObject = stream; //E será um objeto de stream

  video.autoplay = true; //Autoplay ligado
  video.playsInline = true; //Reprodução do video dentro da página, evitando que alguns navegadores abram tela cheia para reproduzir o stream

  //Evita ouvir o próprio áudio local
  if (isLocal) { //Caso a stream seja local, ou seja, a minha própria
    video.muted = true; //Mute o meu stream para que eu não me ouça
  }

  //Nome temporário do usuário
  const username = document.createElement("p");

  //E aqui fazemmos uma verificação com operador ternário (condição ? valorSeTrue : valorSeFalse)
  //Ou seja o username será decidido a partir da seguinte lógica
  //1- A stream é local? Ou seja eu estou transmitindo?
  //2- Se sim, o <p> será o nome Você
  //3- Se a stream não for minha, o nome será o peerID, que é o id do outro peer, sendo o nick que ele criou p entrar
  username.textContent = isLocal ? "Você" : (peerNicks[peerId] || peerId);

  streamBox.appendChild(username); //Adiciona o <p> de identificação do streamer dentro também do elemento pai streamBox
  
  //Adiciona elementos os elementos da stream dentro do container stream box, através do appendChild que insere um elemento filho dentro do pai
  streamBox.appendChild(video); //Adiciona a stream de video dentro do elemento pai streamBox

  let lastRow = streamsContainer.lastElementChild; //Pega a última row existente

  if (!lastRow || lastRow.children.length >= 2) { //Se não existir row OU a row já tiver 2 streams

    lastRow = document.createElement("div"); //Cria nova row

    lastRow.classList.add("row"); //Adiciona class row para fins de estilização

    streamsContainer.appendChild(lastRow); //Renderiza row dentro do container principal

  }

  lastRow.appendChild(streamBox); //Agora adiciona a stream dentro da row

}

function sendMessage(message) { //Criamos a função sendMessage, tendo o message como parâmetro, que é o conteúdo que será enviado ao outro peer

  drone.publish({ //Esse é o método ScaleDrone para enviar mensagem dentro da sala websocket
    room: roomName, // Define qual sala websocket a mensagem será enviada (roomName = "sala-" + salaId)
    message //E o message que é a signaling em si para os outros peers
  });

}

function createPeerConnection(peerId) { //Função para criar a conexão RTC com o peer

  //Cria uma conexão RTC exclusiva para aquele peer
  //Tendo o iceConfig como parâmetro, que é a configuração usada para descobrir rotas de conexão de rede
  const pc = new RTCPeerConnection(iceConfig);

  //Salva dentro do objeto global cada peer individualmente, permitindo assim criar ou cancelar conexões com cada peer especificamente
  //OBS: Diferente do que era anteriomente, que criava uma única conexão global para todos os peers
  peers[peerId] = pc;


//Função para se conectar com o outro peer

/*Dentro da PeerConnection usamos um evento nativo do WebRtc que é o onicecandidate que procura possíveis rotar de conexão, onde cada rota se
torna um Ice Candidate*/
//Usando o event como parâmetro para acessar o objeto event.candidate, que é uma das rotas encontradas para conexão
pc.onicecandidate = (event) => {

  if (event.candidate) { //Caso encontre possíveis rotas de conexão

    sendMessage({ //Envia a signaling, que são sinais que estabelecem as condições da conexão, via ScaleDrone
      candidate: event.candidate, //Aqui enviamos os possíveis caminhos de rede
      target: peerId, //E aqui o target, no caso, o alvo para o envio da signaling é o peerId, ou seja o peer específico que entrou na sala
      sender: drone.clientId //E o sender sendo o peerRemoto
    });

  }
};

//ontrack é um evento nativo do webRTC que envia as tracks (audio e video) de um peer até o outro, através da conexão P2P
//E o event é o objeto das tracks, em que usaremos apenas o event.streams que basicamente são áudio e video
pc.ontrack = (event) => { 

  /*event.streams[0] será um array de MediaStreams que é recebida, e o [0] garante que seja o primeiro stream recebido, que dentro contém 
  áudio e video, prontos para serem reproduzidos*/
  const stream = event.streams[0];
  
  //E por fim chama a função de criar o stream de video, tendo o peerId do peer conectado e o seu stream pronto para ser reproduzido
  createVideoElement(peerId, stream);

};

//Envio de midias para o peer remoto

//Chamamos a stream local, e pegamos as tracks de áudio e video com a função getTracks 
//E usamos o forEach para pegar separadamente cada track
localStream.getTracks().forEach(track => {

  //E aqui é onde de fato a stream começa a ser transmitida
  //Onde o peer adiciona as tracks enviadas com addTrack, tendo como parâmetro cada track associada de acordo com o stream local em questão
  pc.addTrack(track, localStream);

});

 return pc;

}

//Função para negociação da conexão entre os peers

//Por tratar de requisições de conexões (offers), demanda um tempo de resposta do peer, por isso será uma função assíncrona
//Tendo o peerId como parâmetro para identificar o peer que receberá a offer
async function createOffer(peerId) { 

  const pc = peers[peerId]; //Aqui a peerconnection é recuperada com aquele o peer específico conectado

  /*Aqui é onde o navegador cria uma proposta de conexão, com o createOffer, gerando assim um SDP (System Description Protocol) que serão as 
  capacidades de conexão que a offer terá (audio, video, etc), e isso demanda tempo, por isso usa-se o await para aguardar a promise que será 
  gerada, e a resposta estará dentro da const offer*/
  const offer = await pc.createOffer();

  //Com o spd gerado como um objeto js, usamos o setLocalDescription para salvar internamente esse spd dentro da PeerConnection
  await pc.setLocalDescription(offer);

  //Com isso enviamos a offer sdp via ScaleDrone, através do sendMessage
  sendMessage({ //Tendo como objetos
    sdp: pc.localDescription, //O sdp (capacidades de conexão do peer local)
    target: peerId, //E o target, que é o outro peer em específico
    sender: drone.clientId, //E o sender sendo o peerRLocal
    senderNick: meuNick
  });

}

//RESPOSTA DA OFFER

 //Função para processar uma offer recebida, o que envolve respostas que retornam promises, por isso também será assíncrona
 //E o message passado como objeto, que se trata da mensagem enviada via ScaleDrone (sdp e target)
async function handleOffer(message) {

  const peerId = message.sender; //Salvamos na constante o peer que enviou a offer, através do método message.sender

  peerNicks[peerId] = message.senderNick; //Aqui atrelamos o nome do peer gerado, para o nick que o usuario criou no form

  //Com isso é criada a PeerConnection, com o peer específico que enviou a offer, onde caso já exista reutiliza, caso contrário cria uma nova
  const pc = peers[peerId] || createPeerConnection(peerId); 

  await pc.setRemoteDescription( //Aqui é recebida as condições de conexão do peer que enviou a offer
    new RTCSessionDescription(message.sdp) //Com isso transformamos o spd (js) do peer que enviou a offer em um objeto RTC oficial compatível
  );

  const answer = await pc.createAnswer(); //Aqui o peer irá criar uma resposta compatível de acordo com a offer, gerando também um outro sdp

  await pc.setLocalDescription(answer); //Com isso a descrição local do peer, será exatamente a answer anteriormente gerada, e assim salvando-a

  sendMessage({ //E com isso usamos o sendMesage para devolver a resposta para o peer que enviou a offer, via ScaleDrone
    sdp: pc.localDescription, //Com o sdp
    target: peerId, //Para o peer que enviou a offer
    sender: drone.clientId, //E o sender sendo o peerRemoto
    senderNick: meuNick
  });

}

//FUNÇÃO PARA FINALIZAR AS NEGOCIAÇÕES ENTRE OS PEERS

async function handleAnswer(message) { //Função para processar a answer recebida do outro peer, e o (message) para acessar suas propriedades

  //Armazenamos na constante o message.sender que foi quem enviou a answer
  const peerId = message.sender;

  peerNicks[peerId] = message.senderNick; //Novamente trocando o id gerando do peer, pelo nick criado no form

  //E aqui armazenamos a peerconnection exata que enviou a answer também
  const pc = peers[peerId];

//Aqui fazemos uma programação defensiva, onde caso a peerconnection tenha caído, finalizada ou saído, da um return, evitando que o código quebre
  if (!pc) return;

  //Aqui o peer remoto recebe a answer final do outro peer, com as suas capacidades para estabelecer conexão
  await pc.setRemoteDescription( //Onde a descrição remota do outro peer
    new RTCSessionDescription(message.sdp)  //Torna-se de fato a sessão de RTC final estabelecida, com o sdp final
  );

}

//Estabelecido como os peers vão se comunicar, agora é a vez do ICE Candidates que são os meios pelos quais os peers irão se conectar

async function handleCandidate(message) { //Função para descobrir diferentes ICE Candidates (caminhos de rede) entre os peers

  const peerId = message.sender; //Armazenamos na const qual peer enviou o candidate, visto que cada peerconnection tem seus devidos candidates

  const pc = peers[peerId]; //Armazenamos a peerconnection específica daquele peer

//Novamente fazemos programação defensiva, onde caso a peerconnection caia, finalize, etc, da um return, evitando que o código quebre
  if (!pc) return;

  try { //Como o ICE Candidates pode vir a falhar na sua requisição, usamos o método try

    await pc.addIceCandidate( //Usamos o método addIceCandidate para o navegador tentar adicionar aquele possível caminho de rede
      new RTCIceCandidate(message.candidate) //Com isso transformamos o objeto ICE (message.candidate) recebido em um candidate RTC válido
    );

  } catch (err) { //Caso a requisição com o try falhe, usamos o método catch para capturar o eventual erro que tenha ocorrido

    console.error("Erro ao adicionar candidate:", err); //E exibimos no console o erro em si

  }

}

//FUNÇÃO PARA REORGANIZAR OS SLOTS DE STREAM QUANDO ALGUM USER SAI DA SALA 

function reflowStreams() { //Função para reorganizar

  const boxes = Array.from(document.querySelectorAll(".stream-box")); //Selecionamos todos os stream-box e os transformamos em um array real

  streamsContainer.innerHTML = ""; //Limpamos o container antigo

  let row = null; //Mantemos a row nula durante a reconstrução

  boxes.forEach((box, index) => { //Percorremos o array de streams ativas

    //Com todo conteúdo limpo e pronto para ser reconstruído, fazemos a seguinte verificação
    //Se a posição do elemento (index) da box for par, ou seja ao dividir por 2 o RESTO da divisão é zero
/**OBS:ESSA VERIFICAÇÃO É PRÁTICA POIS TODO INDEX DE POSIÇÃO PAR SERÁ AQUELE Q IRÁ INICIAR A DIV, TENDO ASSIM QUE CRIÁ-LA, ENQUANTO O IMPAR NÃO
    (INDEX INICIA DO PONTO ZERO)*/
    if (index % 2 === 0) {
      row = document.createElement("div"); // Cria uma nova div 
      row.classList.add("row"); // Adiciona a class row
      streamsContainer.appendChild(row); //E por fim recoloca a própria row dento do container principal de streams
    }

    row.appendChild(box); //E finalmente recoloca também cada box de video, dentro da row
  });

}

//FUNÇÃO PARA REMOVER O PEER

function removePeer(peerId) { //Função para remover o peer, identificando o peer especificamente (peerId)

  const pc = peers[peerId]; //A constante pc armazena a peerconnection especificamente

  if (pc) { //Verifica se a peerconnection realmente existe para poder fechá-la

    pc.close(); //Caso exista, usa o método close para encerrá-la, finalizando ICE, DTLS, mídias, e negociação túnel P2

    delete peers[peerId]; //E o delete peers para excluir o peer específico do array de peers ativos

  }

  const video = document.getElementById(`video-${peerId}`); //Na constante video armazenamos o elemento HTML da stream do peer removido

  if (video) { //Caso video esteja ativo

    video.parentElement.remove(); //E por fim usamos o método remove para remover o elemento html do peer específico

  }

    // 🔥 AQUI É O FIX
  reflowStreams();

}



//FUNÇÃO GLOCBAL PARA FECHAR TODAS AS CONEXÕES

async function closeAllConnections() { //Criamos uma função para dar um cleanup geral

  for (const peerId in peers) { //Fazemos uma iteração para percorrer todos os peers

    removePeer(peerId); //E com isso usamos a função removerPeer que criamos para remover todas as peerconnections ali existentes
    
  }

  if (localStream) { //Verifica se tem uma stream ativa

      localStream.getTracks().forEach(track => { //Percorre cada track da stream, no caso áudio e video

        track.stop(); //Encerrando então a captura de video, microfone, hardaware e etc

      });
    
    } 

   if (room) { //Verifica se a sala scaledrone está ativa

    room.unsubscribe(); //Se estiver, remove o usuario da sala websocket, parando de ouvir eventos, signaling, real time e etc
  } 

}

//FUNÇÃO PARA FINALIZAR TOAS AS CONEXÕES ANTES DE FECHAR A JANELA

 //Agora será adicionada um evento de escuta para a janela do navegador (window.addEventListener)
 //Onde antes de descarregar/fechar a página (beforeunload)
window.addEventListener("beforeunload", () => {

  

  closeAllConnections(); //Feche todas as conexões WebRTC que estiverem ativas

//OBS: Isso evita que ao fechar a página, as midias de camera, video e afins ainda fiquem ativa, mesmo com a saída do peer da sala

});

async function verificarSalaCheia() { //Criamos uma função para verificar se a sala está cheia

  const { data, error } = await client //Fazemos a requisição buscando os dados e fazendo tratamento de erro
    .from("salas") //Na tabela salas
    .select("users_online, quantidade") //Nas colunas de users online e a quantidade ali no momento
    .eq("id", salaId) //Equiparando o id da sala com o id do banco
    .single(); //Por se tratar de apenas uma sala a ser requisitada, usamos o single, para remover o array e enviar o objeto diretamente


  if (error) { //Tratamente de erro caso falhe a requisição

    console.error("Erro ao verificar sala:", error); //Exibe erro no console

  //Caso dê erro na requisição, interrompe o fluxo do codigo com return 
  //E o false indica a quem chamou a função que a sala não está cheia e pode prosseguir na entrada
    return false;

  }

  if (data.users_online >= data.quantidade) { //Caso os usuários conectados na sala sejam iguais ou maiores que a quantidade permitido

    return true; //Ai sim da um return que interrompe o fluxo do código e a entrada do usuário na sala

  }

  /*E o último return é caso a sala não esteja cheia, onde o segundo if da verificação não irá entrar, e por isso devolvemos algo a função
  que no caso é o return false, indicando que a sala não está cheia e pode prosseguir com a função*/
  return false; 

}

//FUNÇÃO PARA INICIALIZAR A APLICAÇÃO

async function initApp() { //Função para inicializar a aplicação, e também assíncrona pelo uso do await

    if (await verificarSalaCheia()) { //Função para verificar se a sala está cheia, antes de permitir a entrad, se estiver

    alert("Sala cheia!"); //Emite um alert de sala cheia

    window.location.href = "index.html"; //E redireciona o usuario para o hub de salas novamente

    return; //Dando um return e interrompe a execução final do código que seria a conexão na sala

  }


  connectToRoom(); //Aqui conecta websocket, captura camera e mic, escuta signaling, e todas as outras funcionalidades envolvendo os peers

}

initApp(); //E por fim chamamos a função do próprio init, p inicializar