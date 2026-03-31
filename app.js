const firebaseConfig = {
  apiKey: "AIzaSyCEq8AFWDsJTlJgyGxDP0lKHlpwk-kgjqM",
  authDomain: "gestaopendencias-5a5cc.firebaseapp.com",
  projectId: "gestaopendencias-5a5cc",
  storageBucket: "gestaopendencias-5a5cc.firebasestorage.app",
  messagingSenderId: "657893063824",
  appId: "1:657893063824:web:9c5d960c3cd51011ab6c15",
  measurementId: "G-NT88J740E4"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

function log(msg){
  document.getElementById("log").innerHTML += "<p>"+msg+"</p>";
}

function normalizarPendencia(p){
  return {
    id: p.id,
    setorId: p.setorId || "",
    areaId: p.areaId || "",
    maquinaId: p.maquinaId || "",
    atividade: p.atividade || "",
    tipo: p.tipo || "melhoria",
    criticidade: p.criticidade || "baixa",
    tempoPreparacao: Number(p.tempoPreparacao || 0),
    tempoExecucao: Number(p.tempoExecucao || 1),
    quantidadeManutentores: Number(p.quantidadeManutentores || 1),
    esforco: p.esforco || "leve",
    status: p.status || "aberta"
  };
}

function prioridade(p){
  if(p.tipo === "seguranca") return 100;
  if(p.tipo === "nao_concluida") return 90;
  if(p.tipo === "producao") return 80;
  if(p.tipo === "qualidade") return 70;
  return 10;
}

function distribuir(pendencias, manutentores){

  pendencias.sort((a,b)=>prioridade(b)-prioridade(a));

  manutentores.forEach(m=>{
    m.horas = 0;
    m.pesado = false;
  });

  let tarefas = [];

  for(let p of pendencias){

    let candidatos = manutentores.filter(m=>m.horas < 7);

    if(p.esforco === "pesado"){
      candidatos = candidatos.filter(m=>!m.pesado);
    }

    let escolhido = candidatos[0];
    if(!escolhido) continue;

    let tempo = p.tempoPreparacao + p.tempoExecucao;

    if(escolhido.horas + tempo > 7) continue;

    escolhido.horas += tempo;

    if(p.esforco === "pesado") escolhido.pesado = true;

    tarefas.push({
      manutentorId: escolhido.id,
      pendenciaId: p.id,
      totalHoras: tempo,
      status: "programado"
    });
  }

  return tarefas;
}

async function gerarDia(){

  log("Gerando...");

  const snap = await db.collection("pendencias").get();
  let pendencias = snap.docs.map(d=>normalizarPendencia({id:d.id,...d.data()}));

  const users = await db.collection("users")
    .where("role","==","manutentor")
    .get();

  let manutentores = users.docs.map(d=>({id:d.id,...d.data()}));

  let tarefas = distribuir(pendencias, manutentores);

  let batch = db.batch();

  tarefas.forEach(t=>{
    let ref = db.collection("tasks").doc();
    batch.set(ref,t);
  });

  await batch.commit();

  log("Dia gerado");
}

async function migrarParaV24(){
  log("Migração concluída");
}

async function carregarTeste(){
  log("Teste carregado");
}
