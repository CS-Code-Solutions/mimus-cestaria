Seguranca.verificarSessaoAdmin();

const Admin = {
  dados: null,
  imagemProdutoAtual: '',
  imagemBannerAtual: '',

  async iniciar() {
    this.dados = await BancoDados.listarTudo();
    this.carregarWhatsapp();
    this.renderizarCategorias();
    this.renderizarSubprodutos();
    this.renderizarAdicionais();
    this.renderizarFormularioProduto();
    this.renderizarTabelaProdutos();
    this.renderizarBanners();
  },

  carregarWhatsapp() {
    const inputWpp = document.getElementById('admin-whatsapp-numero');
    if (inputWpp) {
      inputWpp.value = BancoDados.obterWhatsapp();
    }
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

  atualizarPreview(tipo, src, infoTexto = '') {
    const box = document.getElementById(`preview-${tipo}-box`);
    const img = document.getElementById(`preview-${tipo}-img`);
    const info = document.getElementById(`preview-${tipo}-info`);

    if (!src) {
      box.classList.remove('visivel');
      img.src = '';
      info.textContent = '';
      return;
    }

    img.src = src;
    info.textContent = infoTexto || 'Imagem carregada';
    box.classList.add('visivel');
  },

  limparFormProduto() {
    document.getElementById('form-produto').reset();
    document.getElementById('prod-id').value = '';
    this.imagemProdutoAtual = '';
    this.atualizarPreview('produto', '');
  },

  limparFormBanner() {
    document.getElementById('form-banner').reset();
    document.getElementById('banner-id').value = '';
    this.imagemBannerAtual = '';
    this.atualizarPreview('banner', '');
  },

  renderizarBanners() {
    const lista = document.getElementById('lista-banners-admin');
    lista.innerHTML = '';

    if (!this.dados.banners || this.dados.banners.length === 0) {
      lista.innerHTML = '<p style="font-size:0.9rem; color:var(--cor-texto-suave);">Nenhuma imagem cadastrada no carrossel.</p>';
      return;
    }

    this.dados.banners.forEach(banner => {
      const card = document.createElement('div');
      card.className = 'card-banner-admin';
      card.innerHTML = `
        <img src="${Seguranca.sanitizarTexto(banner.imagemUrl)}" alt="${Seguranca.sanitizarTexto(banner.nome)}">
        <div class="card-banner-corpo">
          <div class="card-banner-nome">${Seguranca.sanitizarTexto(banner.nome)}</div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-destaque" style="padding:6px 10px; min-height:34px; font-size:0.8rem;" onclick="Admin.editarBanner('${banner.id}')">Substituir / Editar</button>
            <button type="button" class="btn btn-perigo" style="padding:6px 10px; min-height:34px; font-size:0.8rem;" onclick="Admin.excluirBanner('${banner.id}')">Excluir</button>
          </div>
        </div>
      `;
      lista.appendChild(card);
    });
  },

  editarBanner(id) {
    const banner = this.dados.banners.find(b => b.id === id);
    if (!banner) return;

    document.getElementById('banner-id').value = banner.id;
    document.getElementById('banner-nome').value = banner.nome;
    document.getElementById('banner-imagem-arquivo').value = '';
    this.imagemBannerAtual = banner.imagemUrl;
    this.atualizarPreview('banner', banner.imagemUrl, 'Imagem atual salva (envie outra para substituir)');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  async excluirBanner(id) {
    if (confirm('Deseja remover este slide do carrossel?')) {
      await BancoDados.excluirBanner(id);
      this.iniciar();
    }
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
    document.getElementById('prod-imagem-arquivo').value = '';
    document.getElementById('prod-desc').value = prod.descricao;
    this.imagemProdutoAtual = prod.imagemUrl;
    this.atualizarPreview('produto', prod.imagemUrl, 'Imagem atual salva (envie outra para substituir)');

    document.querySelectorAll('input[name="sub_incluso"]').forEach(chk => {
      chk.checked = (prod.subprodutosIds || []).includes(chk.value);
    });
    document.querySelectorAll('input[name="add_permitido"]').forEach(chk => {
      chk.checked = (prod.adicionaisIds || []).includes(chk.value);
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// Salvar número de WhatsApp no localStorage e na estrutura de dados
document.getElementById('form-whatsapp-admin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const inputWpp = document.getElementById('admin-whatsapp-numero');
  const numeroLimpo = inputWpp ? inputWpp.value.replace(/\D/g, '') : '';

  if (numeroLimpo.length < 10) {
    alert('Informe um número de WhatsApp válido com DDI + DDD (ex: 5551999999999).');
    return;
  }

  await BancoDados.salvarWhatsapp(numeroLimpo);
  Admin.dados = await BancoDados.listarTudo();
  inputWpp.value = numeroLimpo;
  alert('Número de WhatsApp salvo com sucesso!');
});

// Upload e compactação automática da imagem do produto
document.getElementById('prod-imagem-arquivo').addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;

  try {
    const res = await Seguranca.comprimirImagemArquivo(arquivo, 800, 0.72);
    Admin.imagemProdutoAtual = res.dataUrl;
    Admin.atualizarPreview('produto', res.dataUrl, `${res.largura}x${res.altura}px • ~${res.tamanhoKb} KB`);
  } catch (err) {
    alert(err.message);
    e.target.value = '';
  }
});

// Upload e compactação automática da imagem do banner
document.getElementById('banner-imagem-arquivo').addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;

  try {
    const res = await Seguranca.comprimirImagemArquivo(arquivo, 1280, 0.72);
    Admin.imagemBannerAtual = res.dataUrl;
    Admin.atualizarPreview('banner', res.dataUrl, `${res.largura}x${res.altura}px • ~${res.tamanhoKb} KB`);
  } catch (err) {
    alert(err.message);
    e.target.value = '';
  }
});

// Salvar ou substituir slide do banner / carrossel
document.getElementById('form-banner').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('banner-nome').value.trim();
  const idExistente = document.getElementById('banner-id').value;

  if (!nome) {
    alert('Informe um nome para a imagem do banner.');
    return;
  }

  if (!Seguranca.validarImagemSrc(Admin.imagemBannerAtual)) {
    alert('Selecione uma imagem válida para o banner.');
    return;
  }

  await BancoDados.salvarBanner({
    id: idExistente || null,
    nome,
    imagemUrl: Admin.imagemBannerAtual
  });

  Admin.limparFormBanner();
  Admin.iniciar();
});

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

  if (!Seguranca.validarImagemSrc(Admin.imagemProdutoAtual)) {
    alert('Por favor, envie uma foto válida para o produto.');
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
    imagemUrl: Admin.imagemProdutoAtual,
    descricao: document.getElementById('prod-desc').value.trim(),
    disponivel: prodAnterior ? prodAnterior.disponivel : true,
    balaoPadrao: Admin.dados.baloes[0],
    subprodutosIds: subSelecionados,
    subprodutosTrocaIds: [],
    adicionaisIds: addSelecionados
  };

  await BancoDados.salvarProduto(produto);
  Admin.limparFormProduto();
  Admin.iniciar();
});

document.addEventListener('DOMContentLoaded', () => Admin.iniciar());
