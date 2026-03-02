if (localStorage.getItem("logado") !== "true") {
  window.location.href = "index.html";
}

function logout() {
  localStorage.removeItem("logado");
  window.location.href = "index.html";
}
function navigate(page) {

  const content = document.getElementById("content");
  const title = document.querySelector(".header h1");

  // remove active de todos
  document.querySelectorAll(".bottom-nav button")
    .forEach(btn => btn.classList.remove("active"));

  // marca botão ativo
  if (page === "dashboard")
    document.querySelector(".bottom-nav button:nth-child(1)").classList.add("active");

  if (page === "novaVenda")
    document.querySelector(".bottom-nav button:nth-child(2)").classList.add("active");

  if (page === "produtos")
    document.querySelector(".bottom-nav button:nth-child(3)").classList.add("active");

  if (page === "clientes")
    document.querySelector(".bottom-nav button:nth-child(4)").classList.add("active");

  // animação
  content.classList.remove("fade-in");
  void content.offsetWidth; // força reflow
  content.classList.add("fade-in");

  // telas
if (page === "dashboard") {

  title.innerText = "Dashboard";

  content.innerHTML = `
    <div id="listaVendas"></div>
  `;

  carregarDashboard();
}

  if (page === "novaVenda") {
  title.innerText = "Nova Venda";

  content.innerHTML = `
    <div class="card">

      <label>Cliente</label>
      <input id="cliente" placeholder="Nome do cliente">

      <label>Código do Produto</label>
      <input id="codigo_produto" placeholder="Código">

      <label>Produto</label>
      <input id="produto" placeholder="Nome do produto">

      <label>Valor</label>
      <input id="valor" placeholder="R$ 0,00">

      <label>Forma de Pagamento</label>
      <select id="forma_pagamento">
        <option value="">Selecione</option>
        <option value="PIX">PIX</option>
        <option value="DINHEIRO">DINHEIRO</option>
        <option value="CARTAO">CARTÃO</option>
      </select>

      <div id="parcelasContainer" class="parcelas-box">
        <label>Parcelas</label>
        <select id="parcelas"></select>
        <div id="simulacaoParcelas" class="simulacao-box"></div>
      </div>

      <button onclick="salvarVenda()">Salvar Venda</button>

    </div>
  `;

  ativarEventosNovaVenda();
}

  if (page === "produtos") {
  
  title.innerText = "Produtos";

  content.innerHTML = `
    <div id="lista-produtos"></div>
  `;

  carregarProdutos();
}

  if (page === "clientes") {
    title.innerText = "Clientes";
    content.innerHTML = `
      <div class="card">
        <p style="color:#8e8e93;">Agora o cliente é digitado direto na venda.</p>
      </div>
    `;
  }

  setTimeout(() => {
  lucide.createIcons();
}, 0);
}
async function carregarClientes() {
  const { data } = await supabaseClient
    .from("clientes")
    .select("*")
    .order("nome");

  const select = document.getElementById("cliente");

  select.innerHTML = `<option value="">Selecione</option>`;

  data.forEach(cliente => {
    select.innerHTML += `
      <option value="${cliente.id}">
        ${cliente.nome}
      </option>
    `;
  });
}
async function salvarVenda() {

  const cliente_nome = document.getElementById("cliente").value.toUpperCase();
  const produto = document.getElementById("produto").value.toUpperCase();
  const codigo_produto = document.getElementById("codigo_produto").value.toUpperCase();

  // Corrige valor mascarado (R$ 1.500,50 → 1500.50)
  let valorTexto = document.getElementById("valor").value
    .replace("R$ ", "")
    .replace(/\./g, "")
    .replace(",", ".");

  const valor_total = parseFloat(valorTexto);

  const forma_pagamento = document.getElementById("forma_pagamento").value;

  let parcelas = 1;

  // Só pega parcelas se for cartão
  if (forma_pagamento === "CARTAO") {
    parcelas = parseInt(document.getElementById("parcelas").value);

    if (!parcelas || parcelas < 1 || parcelas > 24) {
      showToast("Parcelas devem ser entre 1 e 24");
      return;
    }
  }

  // Validação geral
  if (!cliente_nome || !produto || !codigo_produto || !valor_total || !forma_pagamento) {
    showToast("Preencha todos os campos");
    return;
  }
  // Verifica se produto já existe
const { data: produtoExistente } = await supabaseClient
  .from("produtos")
  .select("*")
  .eq("codigo", codigo_produto)
  .single();

// Se não existir, cria
if (!produtoExistente) {
  const { error: erroProduto } = await supabaseClient
    .from("produtos")
    .insert([{
      nome: produto,
  codigo: codigo_produto,
  valor: valor_total
    }]);

  if (erroProduto) {
    console.log("Erro ao salvar produto:", erroProduto);
  }
}

  // 1️⃣ Salvar venda
  const { data: venda, error } = await supabaseClient
    .from("vendas")
    .insert([{
      cliente_nome,
      produto,
      codigo_produto,
      valor_total,
      parcelas,
      forma_pagamento
    }])
    .select()
    .single();

  if (error) {
    showToast("Erro ao salvar venda");
    console.log(error);
    return;
  }

  // 2️⃣ Gerar parcelas automaticamente
  const valorParcela = (valor_total / parcelas).toFixed(2);
  let parcelasArray = [];

  for (let i = 1; i <= parcelas; i++) {

    let dataVencimento = new Date();
    dataVencimento.setMonth(dataVencimento.getMonth() + i);

    parcelasArray.push({
      venda_id: venda.id,
      numero: i,
      valor: valorParcela,
      vencimento: dataVencimento.toISOString().split("T")[0]
    });
  }

  await supabaseClient
    .from("parcelas")
    .insert(parcelasArray);

  showToast("Venda salva com sucesso!");
  navigate("dashboard");
}
document.addEventListener("DOMContentLoaded", () => {
  navigate("dashboard");
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.innerText = message;
  toast.classList.add("show");

  // Vibração leve (20ms)
  if ("vibrate" in navigator) {
    navigator.vibrate(20);
  }

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function ativarEventosNovaVenda() {
  const formaPagamento = document.getElementById("forma_pagamento");
  const parcelasContainer = document.getElementById("parcelasContainer");
  const parcelasSelect = document.getElementById("parcelas");
  const valorInput = document.getElementById("valor");
  const simulacao = document.getElementById("simulacaoParcelas");
  const codigoInput = document.getElementById("codigo_produto");
const produtoInput = document.getElementById("produto");

codigoInput.addEventListener("blur", async function () {

  const codigo = codigoInput.value.toUpperCase();

  if (!codigo) return;

  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .eq("codigo", codigo)
    .single();

  if (data) {

    // Preenche nome
    produtoInput.value = data.nome;

    // Preenche valor formatado
    if (data.valor) {
      let valorFormatado = Number(data.valor)
        .toFixed(2)
        .replace(".", ",");

      valorInput.value = "R$ " + valorFormatado;
    }

    showToast("Produto encontrado");
  }
});

  // Preencher select com 1x até 12x
  parcelasSelect.innerHTML = "";

  for (let i = 1; i <= 12; i++) {
    parcelasSelect.innerHTML += `<option value="${i}">${i}x</option>`;
  }

  // Mostrar/ocultar parcelas
  formaPagamento.addEventListener("change", function () {
    if (this.value === "CARTAO") {
      parcelasContainer.style.display = "block";
parcelasContainer.style.animation = "fadeSlide 0.3s ease";
      atualizarSimulacao();
    } else {
      parcelasContainer.style.display = "none";
simulacao.classList.remove("show");
      simulacao.innerHTML = "";
    }
  });

  // Atualizar simulação ao mudar parcelas
  parcelasSelect.addEventListener("change", atualizarSimulacao);

  // Máscara do valor
  valorInput.addEventListener("input", function (e) {
    let value = e.target.value.replace(/\D/g, "");

    value = (Number(value) / 100).toFixed(2) + "";
    value = value.replace(".", ",");
    value = value.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

    e.target.value = "R$ " + value;

    atualizarSimulacao();
  });

  function atualizarSimulacao() {

  if (formaPagamento.value !== "CARTAO") return;

  let valorTexto = valorInput.value
    .replace("R$ ", "")
    .replace(/\./g, "")
    .replace(",", ".");

  const valorTotal = parseFloat(valorTexto);
  const parcelas = parseInt(parcelasSelect.value);

  if (!valorTotal || !parcelas) {
    simulacao.innerHTML = "";
    simulacao.classList.remove("show");
    return;
  }

  const valorParcela = (valorTotal / parcelas).toFixed(2)
    .replace(".", ",");

  simulacao.innerHTML = `
  <div style="font-size:13px; opacity:0.85;">
    ${parcelas}x de
  </div>
  <div style="font-size:18px; font-weight:700;">
    R$ ${valorParcela}
  </div>
`;

  simulacao.classList.add("show");
}
}async function carregarDashboard() {

  const { data: vendas } = await supabaseClient
    .from("vendas")
    .select(`
      id,
      cliente_nome,
      produto,
      valor_total,
      parcelas (
        id,
        numero,
        valor,
        vencimento,
        paga
      )
    `);

  const container = document.getElementById("listaVendas");
  container.innerHTML = "";

  // Agrupar por cliente
  const clientes = {};

  vendas.forEach(venda => {
    const pendentes = venda.parcelas.filter(p => !p.paga);
    if (pendentes.length === 0) return;

    if (!clientes[venda.cliente_nome]) {
      clientes[venda.cliente_nome] = [];
    }

    clientes[venda.cliente_nome].push(venda);
  });

  Object.keys(clientes).forEach(cliente => {
let totalCliente = 0;
let totalPago = 0;
let totalParcelas = 0;
let parcelasPagas = 0;
let vendasHTML = "";

clientes[cliente].forEach(venda => {

  totalCliente += Number(venda.valor_total);

  venda.parcelas.forEach(parcela => {

    totalParcelas++;

    if (parcela.paga) {
      totalPago += Number(parcela.valor);
      parcelasPagas++;
    } else {

      vendasHTML += `
        <div class="parcela-item">
          <span>
            ${venda.produto} • ${parcela.numero}x — 
            R$ ${Number(parcela.valor).toFixed(2)}
          </span>
          <button class="parcela-btn"
            onclick="marcarComoPaga('${parcela.id}')">
            Pagar
          </button>
        </div>
      `;
    }

  });

});
const progresso = totalCliente > 0 
  ? (totalPago / totalCliente) * 100 
  : 0;

    container.innerHTML += `
      <div class="dashboard-card">
<div class="progress-wrapper">

  <div class="progress-info">
    <span>${Math.round(progresso)}%</span>
    <small>
      ${parcelasPagas} de ${totalParcelas} parcelas pagas
    </small>
  </div>

  <div class="progress-bar">
    <div class="progress-fill"
      style="width:${progresso}%">
    </div>
  </div>

</div>
        <div class="cliente-header"
          onclick="toggleCliente('${cliente.replace(/\s/g,'')}')">

          <h3>${cliente}</h3>
          <div class="cliente-total">
            R$ ${totalCliente.toFixed(2)}
          </div>
        </div>

        <div class="parcelas-container"
          id="cliente-${cliente.replace(/\s/g,'')}">
          ${vendasHTML}
        </div>

      </div>
    `;
  });
}

async function marcarComoPaga(id) {

  const el = document
    .querySelector(`[onclick="marcarComoPaga('${id}')"]`)
    .closest(".parcela-item");

  el.classList.add("fade-out");

  setTimeout(async () => {

    await supabaseClient
      .from("parcelas")
      .update({ paga: true })
      .eq("id", id);

    carregarDashboard();

  }, 250);

  if (navigator.vibrate) {
    navigator.vibrate([10, 30, 10]);
  }
}

function toggleCliente(id) {

  const el = document.getElementById("cliente-" + id);
  const chevron = document.getElementById("chevron-" + id);

  el.classList.toggle("open");
  chevron.classList.toggle("rotate");

  // Vibração leve
  if (navigator.vibrate) {
    navigator.vibrate(8);
  }
}
async function carregarProdutos() {

  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .order("nome", { ascending: true });

  if (error) {
    showToast("Erro ao carregar produtos");
    return;
  }

  let html = "";

  data.forEach(produto => {

    html += `
      <div class="produto-card">
        <div>
          <strong>${produto.nome}</strong>
          <small>Código: ${produto.codigo}</small>
        </div>
        <span class="produto-valor">
          R$ ${Number(produto.valor).toFixed(2)}
        </span>
      </div>
    `;

  });

  document.getElementById("lista-produtos").innerHTML = html;
}