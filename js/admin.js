Seguranca.verificarSessaoAdmin();

const Admin = {
  dados: null,

  async iniciar() {
    this.dados = await BancoDados.listarTudo();
    this.renderizarCategorias();
    this.renderizarSubprodutos();
    this.renderizarAdicionais();
    this.renderizarFormularioProduto();
    this.renderizarTabelaProdutos();
  },

  trocarAba(idAba, btn) {
    document.querySelectorAll('.secao-admin').forEach(s => s.classList.remove('ativa'));
    document.querySelectorAll('.aba-btn').forEach(b => b.classList.remove('ativa'));
    document.getElementById(idAba).classList.add('ativa');
    btn.classList.add('ativa');
  },

  sair() {
    sessionStorage.removeItem('mc_admin_token');
    window.location.href = 'acesso-mc94x.html';
  },

  renderizarCategorias() {
    const tbody = document.getElementById('tabela-categorias-corpo');
    tbody.innerHTML = '';
    this.dados.categorias.forEach(cat => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${Seguranca.sanitizarTexto(cat.nome)}</td>
        <td><button class="btn btn-perigo" style="padding:6px 12px; min-height:34px;" onclick="Admin.excluirCategoria('${cat.id}')">Excluir</button></td>
      `;
      tbody.appendChild(tr);
    });
  },

  async excluirCategoria(id) {
    await BancoDados.excluirCategoria(id);
    this.iniciar();
  },

  renderizarSubprodutos() {
    const tbody = document.getElementById('tabela-subprodutos-corpo');
    tbody.innerHTML = '';
    this.dados.subprodutos.forEach(sub => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${Seguranca.sanitizarTexto(sub.nome)}</td>
        <td><button class="btn btn-perigo" style="padding:6px 12px; min-height:34px;" onclick="Admin.excluirSubproduto('${sub.id}')">Excluir</button></td>
      `;
      tbody.appendChild(tr);
    });
  },

  async excluirSubproduto(id) {
    await BancoDados.excluirSubproduto(id);
    this.iniciar();
  },

  renderizarAdicionais() {
    const tbody = document.getElementById('tabela-adicionais-corpo');
    tbody.innerHTML = '';
    this.dados.adicionais.forEach(add => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${Seguranca.sanitizarTexto(add.nome)}</td>
        <td>R$ ${Number(add.valor).toFixed(2)}</td>
        <td><button class="btn btn-perigo" style="padding:6px 12px; min-height:34px;" onclick="Admin.excluirAdicional('${add.id}')">Excluir</button></td>
      `;
      tbody.appendChild(tr);
    });
  },

  async excluirAdicional(id) {
    await BancoDados.excluirAdicional(id);
    this.iniciar();
  },

  renderizarFormularioProduto() {
    const selCat = document.getElementById('prod-categoria');
    selCat.innerHTML = '';
    this.dados.categorias.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.nome;
      selCat.appendChild(opt);
    });

    const boxSub = document.getElementById('check-subprodutos-inclusos');
    boxSub.innerHTML = '';
    this.dados.subprodutos.forEach(s => {
      boxSub.innerHTML += `
        <label class="item-check">
          <input type="checkbox" name="sub_incluso" value="${s.id}">
          ${Seguranca.sanitizarTexto(s.nome)}
        </label>
      `;
    });

    const boxAdd = document.getElementById('check-adicionais-produto');
    boxAdd.innerHTML = '';
    this.dados.adicionais.forEach(a => {
      boxAdd.innerHTML += `
        <label class="item-check">
          <input type="checkbox" name="add_permitido" value="${a.id}">
          ${Seguranca.sanitizarTexto(a.nome)} (+R$ ${Number(a.valor).toFixed(2)})
        </label>
      `;
    });
  },

  renderizarTabelaProdutos() {
    const tbody = document.getElementById('tabela-produtos-corpo');
    tbody.innerHTML = '';
    this.dados.produtos.forEach(prod => {
      const tr = document.createElement('tr');
      const statusTexto = prod.disponivel ? 'Disponível' : 'Indisponível';
      const statusClasse = prod.disponivel ? 'btn-whatsapp' : 'btn-secundario';

      tr.innerHTML = `
        <td><strong>${Seguranca.sanitizarTexto(prod.nome)}</strong></td>
        <td>R$ ${Number(prod.preco).toFixed(2)}</td>
        <td>
          <button class="btn ${statusClasse}" style="padding:6px 12px; min-height:34px;" onclick="Admin.alternarStatus('${prod.id}')">
            ${statusTexto}
          </button>
        </td>
        <td style="display:flex; gap:6px;">
          <button class="btn btn-destaque" style="padding:6px 12px; min-height:34px;" onclick="Admin.editarProduto('${prod.id}')">Editar</button>
          <button class="btn btn-perigo" style="padding:6px 12px; min-height:34px;" onclick="Admin.excluirProduto('${prod.id}')">Excluir</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  async alternarStatus(id) {
    await BancoDados.alternarDisponibilidade(id);
    this.iniciar();
  },

  async excluirProduto(id) {
    if (confirm('Deseja realmente excluir este produto?')) {
      await BancoDados.excluirProduto(id);
      this.iniciar();
    }
  },

  editarProduto(id) {
    const prod = this.dados.produtos.find(p => p.id === id);
    if (!prod) return;

    document.getElementById('prod-id').value = prod.id;
    document.getElementById('prod-nome').value = prod.nome;
    document.getElementById('prod-categoria').value = prod.categoriaId;
    document.getElementById('prod-preco').value = prod.preco;
    document.getElementById('prod-imagem').value = prod.imagemUrl;
    document.getElementById('prod-desc').value = prod.descricao;

    document.querySelectorAll('input[name="sub_incluso"]').forEach(chk => {
      chk.checked = (prod.subprodutosIds || []).includes(chk.value);
    });
    document.querySelectorAll('input[name="add_permitido"]').forEach(chk => {
      chk.checked = (prod.adicionaisIds || []).includes(chk.value);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// Eventos de envio dos formulários
document.getElementById('form-categoria').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('cat-nome').value.trim();
  if (nome) {
    await BancoDados.salvarCategoria(nome);
    e.target.reset();
    Admin.iniciar();
  }
});

document.getElementById('form-subproduto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('sub-nome').value.trim();
  if (nome) {
    await BancoDados.salvarSubproduto(nome);
    e.target.reset();
    Admin.iniciar();
  }
});

document.getElementById('form-adicional').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('add-nome').value.trim();
  const valor = document.getElementById('add-valor').value;
  if (nome && valor !== '') {
    await BancoDados.salvarAdicional(nome, valor);
    e.target.reset();
    Admin.iniciar();
  }
});

document.getElementById('form-produto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const urlImg = document.getElementById('prod-imagem').value.trim();

  if (!Seguranca.validarUrlImagem(urlImg)) {
    alert('Por favor, insira uma URL válida de imagem (http:// ou https://). Imagens em Base64 não são permitidas.');
    return;
  }

  const subSelecionados = Array.from(document.querySelectorAll('input[name="sub_incluso"]:checked')).map(c => c.value);
  const addSelecionados = Array.from(document.querySelectorAll('input[name="add_permitido"]:checked')).map(c => c.value);

  const idExistente = document.getElementById('prod-id').value;
  const prodAnterior = idExistente ? Admin.dados.produtos.find(p => p.id === idExistente) : null;

  const produto = {
    id: idExistente || null,
    nome: document.getElementById('prod-nome').value.trim(),
    categoriaId: document.getElementById('prod-categoria').value,
    preco: parseFloat(document.getElementById('prod-preco').value),
    imagemUrl: urlImg,
    descricao: document.getElementById('prod-desc').value.trim(),
    disponivel: prodAnterior ? prodAnterior.disponivel : true,
    balaoPadrao: Admin.dados.baloes[0],
    subprodutosIds: subSelecionados,
    subprodutosTrocaIds: [], // Vazio permite trocar por qualquer subproduto cadastrado no menu
    adicionaisIds: addSelecionados
  };

  await BancoDados.salvarProduto(produto);
  document.getElementById('prod-id').value = '';
  e.target.reset();
  Admin.iniciar();
});

document.addEventListener('DOMContentLoaded', () => Admin.iniciar());
