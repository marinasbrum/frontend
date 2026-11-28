const API_URL = 'http://localhost:3000/produtos';

// ELEMENTOS HTML
const form = document.querySelector('#produto-form');
const produtoList = document.querySelector('#produto-list');
const refreshButton = document.querySelector('#refresh-button');
const message = document.querySelector('#message');
const editModal = document.querySelector('#edit-modal');
const editForm = document.querySelector('#edit-produto-form');
const cancelEditButton = document.querySelector('#cancel-edit');

// COMUNICAÇÃO COM A API

async function requisicaoAPI(url, options = {}) {
  const resposta = await fetch(url, options);

  const conteudo = await resposta.text();

  let dados = null;

  if (conteudo) {
    try {
      dados = JSON.parse(conteudo);
    } catch {
      dados = conteudo;
    }
  }

  if (!resposta.ok) {
    const detalhe = dados?.message || 'Erro na comunicação com a API';
    throw new Error(detalhe);
  }

  return dados;
}

// UTILITÁRIOS

function mostrarMensagem(texto) {
  message.textContent = texto;
}

function validarProduto(nome, preco, quantidade) {
  if (!nome.trim()) {
    mostrarMensagem('Informe o nome do produto.');
    return false;
  }

  if (!Number.isFinite(preco) || !Number.isFinite(quantidade)) {
    mostrarMensagem('Informe valores válidos para preço e quantidade.');
    return false;
  }

  if (preco < 0 || quantidade < 0) {
    mostrarMensagem('Preço e quantidade não podem ser negativos.');
    return false;
  }

  return true;
}

function criarBotao(texto, classe, acao, desabilitado = false) {
  const botao = document.createElement('button');

  botao.type = 'button';
  botao.textContent = texto;
  botao.className = classe;
  botao.disabled = desabilitado;

  botao.addEventListener('click', acao);

  return botao;
}

// LISTAR PRODUTOS

async function carregarProdutos() {
  try {
    const produtos = await requisicaoAPI(API_URL);

    produtoList.innerHTML = '';

    if (!produtos || produtos.length === 0) {
      const vazio = document.createElement('p');
      vazio.textContent = 'Nenhum produto cadastrado.';
      produtoList.appendChild(vazio);
      return;
    }

    produtos.forEach((produto) => {
      const elemento = document.createElement('div');
      elemento.className = 'produto';

      // Nome
      const titulo = document.createElement('h3');
      titulo.textContent = produto.nome;

      // Preço
      const preco = document.createElement('p');
      preco.textContent = `Preço: R$ ${Number(produto.preco).toFixed(2)}`;

      // Quantidade
      const quantidade = document.createElement('p');
      quantidade.textContent = `Quantidade: ${produto.quantidade}`;

      // Disponibilidade
      const disponivel = document.createElement('p');
      disponivel.textContent =
        `Disponível: ${produto.disponivel ? 'Sim' : 'Não'}`;

      // Botão editar
      const botaoEditar = criarBotao(
        'Editar',
        'btn-editar',
        () => abrirEdicao(produto)
      );

      // Botão disponível
      const botaoDisponivel = criarBotao(
        'Marcar como disponível',
        'btn-concluida',
        () => atualizarDisponibilidade(produto.id, true),
        produto.disponivel === true
      );

      // Botão indisponível
      const botaoIndisponivel = criarBotao(
        'Marcar como indisponível',
        'btn-processando',
        () => atualizarDisponibilidade(produto.id, false),
        produto.disponivel === false
      );

      // Botão excluir
      const botaoExcluir = criarBotao(
        'Excluir',
        'btn-excluir',
        () => excluirProduto(produto.id)
      );

      // Montagem do elemento
      elemento.append(
        titulo,
        preco,
        quantidade,
        disponivel,
        botaoEditar,
        botaoDisponivel,
        botaoIndisponivel,
        botaoExcluir
      );

      produtoList.appendChild(elemento);
    });

  } catch (erro) {
    mostrarMensagem('Não foi possível carregar os produtos.');
    console.error(erro);
  }
}

// CADASTRAR PRODUTO

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const nome = document.querySelector('#nome').value.trim();
  const preco = Number(document.querySelector('#preco').value);
  const quantidade = Number(document.querySelector('#quantidade').value);

  if (!validarProduto(nome, preco, quantidade)) {
    return;
  }

  const novoProduto = {
    nome,
    preco,
    quantidade,
  };

  try {
    await requisicaoAPI(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(novoProduto),
    });

    mostrarMensagem('Produto cadastrado com sucesso!');

    form.reset();

    await carregarProdutos();

  } catch (erro) {
    mostrarMensagem('Não foi possível cadastrar o produto.');
    console.error(erro);
  }
});

// ATUALIZAR DISPONIBILIDADE

async function atualizarDisponibilidade(id, disponivel) {
  try {
    await requisicaoAPI(`${API_URL}/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ disponivel }),
    });

    mostrarMensagem(
      `Produto marcado como ${disponivel ? 'disponível' : 'indisponível'}.`
    );

    await carregarProdutos();

  } catch (erro) {
    mostrarMensagem('Erro ao atualizar a disponibilidade.');
    console.error(erro);
  }
}

// EXCLUIR PRODUTO

async function excluirProduto(id) {
  const confirmar = confirm(
    'Deseja realmente excluir este produto?'
  );

  if (!confirmar) {
    return;
  }

  try {
    await requisicaoAPI(`${API_URL}/${id}`, {
      method: 'DELETE',
    });

    mostrarMensagem('Produto excluído com sucesso!');

    await carregarProdutos();

  } catch (erro) {
    mostrarMensagem('Não foi possível excluir o produto.');
    console.error(erro);
  }
}

// EDITAR PRODUTO

async function abrirEdicao(produto) {
  try {
    // CONSULTAR UM PRODUTO (GET /produtos/:id)
    const dados = await requisicaoAPI(`${API_URL}/${produto.id}`);

    document.querySelector('#edit-id').value = dados.id;
    document.querySelector('#edit-nome').value = dados.nome;
    document.querySelector('#edit-preco').value = dados.preco;
    document.querySelector('#edit-quantidade').value = dados.quantidade;

    editModal.style.display = 'flex';

  } catch (erro) {
    mostrarMensagem('Não foi possível consultar o produto.');
    console.error(erro);
  }
}

function fecharEdicao() {
  editModal.style.display = 'none';
  editForm.reset();
}

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const id = document.querySelector('#edit-id').value;
  const nome = document.querySelector('#edit-nome').value.trim();
  const preco = Number(document.querySelector('#edit-preco').value);
  const quantidade = Number(document.querySelector('#edit-quantidade').value);

  if (!validarProduto(nome, preco, quantidade)) {
    return;
  }

  const produtoAtualizado = {
    nome,
    preco,
    quantidade,
  };

  try {
    await requisicaoAPI(`${API_URL}/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(produtoAtualizado),
    });

    fecharEdicao();

    mostrarMensagem('Produto atualizado com sucesso!');

    await carregarProdutos();

  } catch (erro) {
    mostrarMensagem('Não foi possível atualizar o produto.');
    console.error(erro);
  }
});

// EVENTOS DOS BOTÕES

refreshButton.addEventListener('click', carregarProdutos);

cancelEditButton.addEventListener('click', fecharEdicao);

// Fechar modal clicando fora do formulário
editModal.addEventListener('click', (event) => {
  if (event.target === editModal) {
    fecharEdicao();
  }
});

// Fechar modal pressionando ESC
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && editModal.style.display === 'flex') {
    fecharEdicao();
  }
});

// INICIALIZAÇÃO

carregarProdutos();
