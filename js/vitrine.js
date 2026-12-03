const Vitrine = {
  dados: null,
  categoriaAtiva: 'todas',
  produtoSelecionado: null,
  carrinho: [],
  indiceBanner: 0,
  timerBanner: null,

  async iniciar() {
    this.dados = await BancoDados.listarTudo();
    this.configurarTopo();
    this.iniciarCarrosselBanner();
    this.renderizarCategorias();
    this.renderizarProdutos();
  },

  configurarTopo() {
    document.getElementById('logo-loja').src = CONFIG_LOJA.logoUrl;
    document.getElementById('banner-titulo').textContent = CONFIG_LOJA.bannerTitulo;
    document.getElementById('banner-subtitulo').textContent = CONFIG_LOJA.bannerSubtitulo;

    const linkWpp = `https://wa.me/${CONFIG_LOJA.whatsapp}?text=${encodeURIComponent('Olá! Vim pelo site da Mimun Cestaria e gostaria de tirar uma dúvida.')}`;
    document.getElementById('btn-wpp-topo').href = linkWpp;
    document.getElementById('btn-flutuante-wpp').href = linkWpp;
  },

  iniciarCarrosselBanner() {
    if (this.timerBanner) {
      clearInterval(this.timerBanner);
      this.timerBanner = null;
    }

    const slides = (this.dados && Array.isArray(this.dados.banners) && this.dados.banners.length > 0)
      ? this.dados.banners
      : [];

    const bannerEl = document.getElementById('banner-hero');
    if (!bannerEl || slides.length === 0) return;

    this.indiceBanner = 0;
    const aplicarSlide = () => {
      const atual = slides[this.indiceBanner % slides.length];
      if (atual && Seguranca.validarImagemSrc(atual.imagemUrl)) {
        bannerEl.style.backgroundImage = `url('${atual.imagemUrl}')`;
      }
    };

    aplicarSlide();

    if (slides.length > 1) {
      this.timerBanner = setInterval(() => {
        this.indiceBanner = (this.indiceBanner + 1) % slides.length;
        aplicarSlide();
      }, CONFIG_LOJA.intervaloCarrosselMs || 4500);
    }
  },

  formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  },

  renderizarCategorias() {
    const container = document.getElementById('filtros-categorias');
    container.innerHTML = '';

    const btnTodas = document.createElement('button');
    btnTodas.className = `chip-categoria ${this.categoriaAtiva === 'todas' ? 'ativo' : ''}`;
    btnTodas.textContent = 'Todas as Cestas';
    btnTodas.onclick = () => {
      this.categoriaAtiva = 'todas';
      this.renderizarCategorias();
      this.renderizarProdutos();
    };
    container.appendChild(btnTodas);

    this.dados.categorias.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = `chip-categoria ${this.categoriaAtiva === cat.id ? 'ativo' : ''}`;
      btn.textContent = cat.nome;
      btn.onclick = () => {
        this.categoriaAtiva = cat.id;
        this.renderizarCategorias();
        this.renderizarProdutos();
      };
      container.appendChild(btn);
    });
  },

  renderizarProdutos() {
    const grade = document.getElementById('grade-produtos');
    grade.innerHTML = '';

    const filtrados = this.categoriaAtiva === 'todas'
      ? this.dados.produtos
      : this.dados.produtos.filter(p => p.categoriaId === this.categoriaAtiva);

    filtrados.forEach(prod => {
      const cat = this.dados.categorias.find(c => c.id === prod.categoriaId);
      const card = document.createElement('article');
      card.className = `card-produto ${!prod.disponivel ? 'indisponivel' : ''}`;

      const seloHtml = !prod.disponivel ? `<span class="selo-indisponivel">Indisponível</span>` : '';
      const btnTexto = prod.disponivel ? 'Adicionar ao Carrinho' : 'Indisponível';
      const btnClasse = prod.disponivel ? 'btn-primario' : 'btn-secundario';
      const imgSegura = Seguranca.sanitizarTexto(prod.imagemUrl);
      const nomeSeguro = Seguranca.sanitizarTexto(prod.nome);

      card.innerHTML = `
        ${seloHtml}
        <img class="card-img" src="${imgSegura}" alt="${nomeSeguro}" loading="lazy">
        <div class="miniatura-vitrine-box">
          <img class="miniatura-vitrine-img" src="${imgSegura}" alt="Miniatura de ${nomeSeguro}" loading="lazy">
          <span class="miniatura-vitrine-texto">Pré-visualização em miniatura • ${prod.disponivel ? 'Toque para personalizar' : 'Indisponível'}</span>
        </div>
        <div class="card-corpo">
          <span class="card-categoria-tag">${Seguranca.sanitizarTexto(cat ? cat.nome : 'Cesta')}</span>
          <h3 class="card-titulo">${nomeSeguro}</h3>
          <p class="card-desc">${Seguranca.sanitizarTexto(prod.descricao)}</p>
          <div class="card-rodape">
            <span class="card-preco">${this.formatarMoeda(prod.preco)}</span>
            <button class="btn ${btnClasse}" ${!prod.disponivel ? 'disabled' : ''} data-id="${prod.id}">
              ${btnTexto}
            </button>
          </div>
        </div>
      `;

      if (prod.disponivel) {
        card.querySelector('.card-rodape button').onclick = () => this.abrirModalProduto(prod.id);
        card.querySelector('.miniatura-vitrine-img').onclick = () => this.abrirModalProduto(prod.id);
      }

      grade.appendChild(card);
    });
  },

  abrirModalProduto(produtoId) {
    const prod = this.dados.produtos.find(p => p.id === produtoId);
    if (!prod || !prod.disponivel) return;

    this.produtoSelecionado = prod;
    document.getElementById('modal-titulo').textContent = prod.nome;
    document.getElementById('modal-desc').textContent = prod.descricao;

    const selectBalao = document.getElementById('select-balao');
    selectBalao.innerHTML = '';
    this.dados.baloes.forEach(balao => {
      const opt = document.createElement('option');
      opt.value = balao;
      opt.textContent = balao;
      if (balao === prod.balaoPadrao) opt.selected = true;
      selectBalao.appendChild(opt);
    });

    const listaSub = document.getElementById('lista-troca-subprodutos');
    listaSub.innerHTML = '';
    const opcoesTroca = (prod.subprodutosTrocaIds && prod.subprodutosTrocaIds.length > 0)
      ? this.dados.subprodutos.filter(s => prod.subprodutosTrocaIds.includes(s.id))
      : this.dados.subprodutos;

    (prod.subprodutosIds || []).forEach((subId, index) => {
      const subOriginal = this.dados.subprodutos.find(s => s.id === subId);
      if (!subOriginal) return;

      const div = document.createElement('div');
      div.className = 'linha-subproduto';
      div.innerHTML = `<label style="font-size: 0.8rem; font-weight: 700;">Item ${index + 1} (Original: ${Seguranca.sanitizarTexto(subOriginal.nome)})</label>`;

      const select = document.createElement('select');
      select.className = 'select-padrao select-subproduto-item';
      opcoesTroca.forEach(op => {
        const option = document.createElement('option');
        option.value = op.nome;
        option.textContent = op.nome;
        if (op.id === subId) option.selected = true;
        select.appendChild(option);
      });

      div.appendChild(select);
      listaSub.appendChild(div);
    });

    const listaAdd = document.getElementById('lista-adicionais-modal');
    listaAdd.innerHTML = '';
    const adicionaisDisponiveis = this.dados.adicionais.filter(a => (prod.adicionaisIds || []).includes(a.id));

    if (adicionaisDisponiveis.length === 0) {
      listaAdd.innerHTML = '<p style="font-size:0.85rem; color:var(--cor-texto-suave);">Nenhum adicional disponível para esta cesta.</p>';
    } else {
      adicionaisDisponiveis.forEach(add => {
        const label = document.createElement('label');
        label.className = 'linha-adicional';
        label.innerHTML = `
          <span>
            <input type="checkbox" class="check-adicional" data-nome="${Seguranca.sanitizarTexto(add.nome)}" data-valor="${add.valor}">
            ${Seguranca.sanitizarTexto(add.nome)}
          </span>
          <strong style="color: var(--cor-primaria);">+ ${this.formatarMoeda(add.valor)}</strong>
        `;
        label.querySelector('input').onchange = () => this.recalcularPrecoModal();
        listaAdd.appendChild(label);
      });
    }

    this.recalcularPrecoModal();
    document.getElementById('modal-produto').classList.add('aberto');
  },

  recalcularPrecoModal() {
    if (!this.produtoSelecionado) return;
    let total = Number(this.produtoSelecionado.preco);

    document.querySelectorAll('.check-adicional:checked').forEach(chk => {
      total += Number(chk.dataset.valor);
    });

    document.getElementById('modal-preco-total').textContent = this.formatarMoeda(total);
  },

  fecharModalProduto() {
    document.getElementById('modal-produto').classList.remove('aberto');
    this.produtoSelecionado = null;
  },

  confirmarAdicaoCarrinho() {
    if (!this.produtoSelecionado) return;

    const balaoEscolhido = document.getElementById('select-balao').value;
    const subprodutosEscolhidos = Array.from(document.querySelectorAll('.select-subproduto-item')).map(s => s.value);

    const adicionaisEscolhidos = [];
    let somaAdicionais = 0;
    document.querySelectorAll('.check-adicional:checked').forEach(chk => {
      const val = Number(chk.dataset.valor);
      somaAdicionais += val;
      adicionaisEscolhidos.push({ nome: chk.dataset.nome, valor: val });
    });

    const valorFinalItem = Number(this.produtoSelecionado.preco) + somaAdicionais;

    this.carrinho.push({
      uid: Date.now(),
      produtoNome: this.produtoSelecionado.nome,
      balao: balaoEscolhido,
      subprodutos: subprodutosEscolhidos,
      adicionais: adicionaisEscolhidos,
      valorTotal: valorFinalItem
    });

    this.fecharModalProduto();
    this.atualizarCarrinhoUI();
    this.abrirCarrinho();
  },

  removerDoCarrinho(uid) {
    this.carrinho = this.carrinho.filter(item => item.uid !== uid);
    this.atualizarCarrinhoUI();
  },

  atualizarCarrinhoUI() {
    document.getElementById('badge-carrinho').textContent = this.carrinho.length;
    const lista = document.getElementById('itens-carrinho-lista');
    const formEntrega = document.getElementById('form-entrega-carrinho');
    lista.innerHTML = '';

    if (this.carrinho.length === 0) {
      lista.innerHTML = '<p style="text-align:center; color:var(--cor-texto-suave); margin-top:30px;">Seu carrinho está vazio.</p>';
      formEntrega.style.display = 'none';
      document.getElementById('carrinho-total-geral').textContent = 'R$ 0,00';
      return;
    }

    formEntrega.style.display = 'block';
    let totalGeral = 0;

    this.carrinho.forEach(item => {
      totalGeral += item.valorTotal;
      const div = document.createElement('div');
      div.className = 'item-carrinho';

      const addsTexto = item.adicionais.length > 0
        ? item.adicionais.map(a => `${a.nome} (+${this.formatarMoeda(a.valor)})`).join(', ')
        : 'Nenhum';

      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
          <strong>${Seguranca.sanitizarTexto(item.produtoNome)}</strong>
          <button onclick="Vitrine.removerDoCarrinho(${item.uid})" style="background:none; border:none; color:var(--cor-erro); font-weight:700; cursor:pointer;">Remover</button>
        </div>
        <div class="item-carrinho-detalhes">
          <div><strong>Balão:</strong> ${Seguranca.sanitizarTexto(item.balao)}</div>
          <div><strong>Itens:</strong> ${Seguranca.sanitizarTexto(item.subprodutos.join(', '))}</div>
          <div><strong>Adicionais:</strong> ${Seguranca.sanitizarTexto(addsTexto)}</div>
        </div>
        <div style="font-weight:900; color:var(--cor-primaria);">${this.formatarMoeda(item.valorTotal)}</div>
      `;
      lista.appendChild(div);
    });

    document.getElementById('carrinho-total-geral').textContent = this.formatarMoeda(totalGeral);
  },

  abrirCarrinho() {
    this.atualizarCarrinhoUI();
    document.getElementById('drawer-carrinho').classList.add('aberto');
  },

  fecharCarrinho() {
    document.getElementById('drawer-carrinho').classList.remove('aberto');
  },

  finalizarPedidoWhatsApp() {
    if (this.carrinho.length === 0) {
      alert('Adicione pelo menos uma cesta ao carrinho antes de finalizar.');
      return;
    }

    const recebedor = document.getElementById('pedido-recebedor').value.trim();
    const endereco = document.getElementById('pedido-endereco').value.trim();
    const pagamento = document.getElementById('pedido-pagamento').value;

    if (!recebedor || !endereco) {
      alert('Por favor, preencha o nome de quem vai receber e o endereço de entrega.');
      return;
    }

    let mensagem = `*NOVO PEDIDO - MIMUN CESTARIA*\n\n`;
    let totalGeral = 0;

    this.carrinho.forEach((item, index) => {
      totalGeral += item.valorTotal;
      mensagem += `*${index + 1}. ${item.produtoNome}* - ${this.formatarMoeda(item.valorTotal)}\n`;
      mensagem += `• Balão: ${item.balao}\n`;
      mensagem += `• Itens: ${item.subprodutos.join(', ')}\n`;
      if (item.adicionais.length > 0) {
        mensagem += `• Adicionais: ${item.adicionais.map(a => a.nome).join(', ')}\n`;
      }
      mensagem += `\n`;
    });

    mensagem += `*Total do Pedido:* ${this.formatarMoeda(totalGeral)}\n`;
    mensagem += `*Forma de Pagamento:* ${pagamento}\n\n`;
    mensagem += `*Dados de Entrega:*\n`;
    mensagem += `• Recebedor: ${recebedor}\n`;
    mensagem += `• Endereço: ${endereco}\n\n`;
    mensagem += `_Observação: Enviarei qualquer dúvida ou informação complementar na mensagem seguinte._`;

    const url = `https://wa.me/${CONFIG_LOJA.whatsapp}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank', 'noopener');
  }
};

document.addEventListener('DOMContentLoaded', () => Vitrine.iniciar());
