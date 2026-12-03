const CHAVE_CARRINHO_LOCAL = 'mimus_carrinho_vitrine_v1';

const Vitrine = {
  dados: null,
  categoriaAtiva: 'todas',
  produtoSelecionado: null,
  carrinho: [],
  indiceBanner: 0,
  timerBanner: null,

  async iniciar() {
    this.carregarCarrinhoSalvo();
    this.dados = await BancoDados.listarTudo();
    this.configurarTopo();
    this.iniciarCarrosselBanner();
    this.renderizarCategorias();
    this.renderizarProdutos();
    this.atualizarCarrinhoUI();
  },

  carregarCarrinhoSalvo() {
    try {
      const salvo = localStorage.getItem(CHAVE_CARRINHO_LOCAL);
      if (!salvo) {
        this.carrinho = [];
        return;
      }
      const parsed = JSON.parse(salvo);
      this.carrinho = Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      this.carrinho = [];
    }
  },

  salvarCarrinhoLocal() {
    try {
      localStorage.setItem(CHAVE_CARRINHO_LOCAL, JSON.stringify(this.carrinho));
    } catch (err) {
      // Ignora erro de armazenamento se indisponível
    }
  },

  limparCarrinhoAposEnvio() {
    this.carrinho = [];
    this.salvarCarrinhoLocal();

    const recebedorInput = document.getElementById('pedido-recebedor');
    const enderecoInput = document.getElementById('pedido-endereco');
    const pagamentoInput = document.getElementById('pedido-pagamento');
    if (recebedorInput) recebedorInput.value = '';
    if (enderecoInput) enderecoInput.value = '';
    if (pagamentoInput) pagamentoInput.value = 'PIX';

    this.fecharCarrinho();
    this.atualizarCarrinhoUI();
  },

  obterWhatsappAtivo() {
    if (this.dados && this.dados.config && this.dados.config.whatsapp) {
      return String(this.dados.config.whatsapp).replace(/\D/g, '');
    }
    if (typeof BancoDados !== 'undefined' && typeof BancoDados.obterWhatsapp === 'function') {
      return String(BancoDados.obterWhatsapp()).replace(/\D/g, '');
    }
    return String(CONFIG_LOJA.whatsapp || '').replace(/\D/g, '');
  },

  obterInstagramAtivo() {
    const padraoIg = 'https://www.instagram.com/mimus_cestaria?gwpx=ZWY2bzF2Mnk3ZXhl';
    if (this.dados && this.dados.config && this.dados.config.instagramUrl) {
      return this.dados.config.instagramUrl;
    }
    return CONFIG_LOJA.instagramUrl || padraoIg;
  },

  configurarTopo() {
    const logoEl = document.getElementById('logo-loja');
    if (logoEl && CONFIG_LOJA.logoUrl) {
      logoEl.src = CONFIG_LOJA.logoUrl;
    }

    const tituloEl = document.getElementById('banner-titulo');
    const subtituloEl = document.getElementById('banner-subtitulo');
    if (tituloEl) tituloEl.textContent = CONFIG_LOJA.bannerTitulo || '';
    if (subtituloEl) subtituloEl.textContent = CONFIG_LOJA.bannerSubtitulo || '';

    const whatsappNumero = this.obterWhatsappAtivo();
    const linkWpp = `https://wa.me/${whatsappNumero}?text=${encodeURIComponent('Olá! Vim pelo site da Mimus Cestaria e gostaria de tirar uma dúvida.')}`;
    const btnTopo = document.getElementById('btn-wpp-topo');
    if (btnTopo) btnTopo.href = linkWpp;

    const linkIg = this.obterInstagramAtivo();
    const btnIgRodape = document.getElementById('btn-ig-rodape');
    if (btnIgRodape) btnIgRodape.href = linkIg;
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
    if (!container) return;
    container.innerHTML = '';

    const btnTodas = document.createElement('button');
    btnTodas.type = 'button';
    btnTodas.className = `chip-categoria ${this.categoriaAtiva === 'todas' ? 'ativo' : ''}`;
    btnTodas.textContent = 'Todas as Cestas';
    btnTodas.onclick = () => {
      this.categoriaAtiva = 'todas';
      this.renderizarCategorias();
      this.renderizarProdutos();
    };
    container.appendChild(btnTodas);

    (this.dados.categorias || []).forEach(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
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
    if (!grade) return;
    grade.innerHTML = '';

    const produtos = this.dados.produtos || [];
    const filtrados = this.categoriaAtiva === 'todas'
      ? produtos
      : produtos.filter(p => p.categoriaId === this.categoriaAtiva);

    if (filtrados.length === 0) {
      grade.innerHTML = '<p style="color:var(--cor-texto-suave); padding:20px 0;">Nenhuma cesta encontrada nesta categoria.</p>';
      return;
    }

    filtrados.forEach(prod => {
      const cat = (this.dados.categorias || []).find(c => c.id === prod.categoriaId);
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
        <div class="card-corpo">
          <span class="card-categoria-tag">${Seguranca.sanitizarTexto(cat ? cat.nome : 'Cesta')}</span>
          <h3 class="card-titulo">${nomeSeguro}</h3>
          <p class="card-desc">${Seguranca.sanitizarTexto(prod.descricao)}</p>
          <div class="card-rodape">
            <span class="card-preco">${this.formatarMoeda(prod.preco)}</span>
            <button type="button" class="btn ${btnClasse}" ${!prod.disponivel ? 'disabled' : ''} data-id="${prod.id}">
              ${btnTexto}
            </button>
          </div>
        </div>
      `;

      if (prod.disponivel) {
        const btnAdd = card.querySelector('.card-rodape button');
        if (btnAdd) btnAdd.onclick = () => this.abrirModalProduto(prod.id);
      }

      grade.appendChild(card);
    });
  },

  abrirModalProduto(produtoId) {
    const prod = (this.dados.produtos || []).find(p => p.id === produtoId);
    if (!prod || !prod.disponivel) return;

    this.produtoSelecionado = prod;
    document.getElementById('modal-titulo').textContent = prod.nome;
    document.getElementById('modal-desc').textContent = prod.descricao;

    const selectBalao = document.getElementById('select-balao');
    selectBalao.innerHTML = '';
    (this.dados.baloes || []).forEach(balao => {
      const opt = document.createElement('option');
      opt.value = balao;
      opt.textContent = balao;
      if (balao === prod.balaoPadrao) opt.selected = true;
      selectBalao.appendChild(opt);
    });

    const listaSub = document.getElementById('lista-troca-subprodutos');
    listaSub.innerHTML = '';
    const opcoesTroca = (prod.subprodutosTrocaIds && prod.subprodutosTrocaIds.length > 0)
      ? (this.dados.subprodutos || []).filter(s => prod.subprodutosTrocaIds.includes(s.id))
      : (this.dados.subprodutos || []);

    const inclusos = prod.subprodutosIds || [];
    if (inclusos.length === 0) {
      listaSub.innerHTML = '<p style="font-size:0.85rem; color:var(--cor-texto-suave);">Itens padrão conforme descrição da cesta.</p>';
    } else {
      inclusos.forEach((subId, index) => {
        const subOriginal = (this.dados.subprodutos || []).find(s => s.id === subId);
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
    }

    const listaAdd = document.getElementById('lista-adicionais-modal');
    listaAdd.innerHTML = '';
    const adicionaisDisponiveis = (this.dados.adicionais || []).filter(a => (prod.adicionaisIds || []).includes(a.id));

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
        const chk = label.querySelector('input');
        if (chk) chk.onchange = () => this.recalcularPrecoModal();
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
      uid: Date.now() + Math.floor(Math.random() * 1000),
      produtoNome: this.produtoSelecionado.nome,
      balao: balaoEscolhido,
      subprodutos: subprodutosEscolhidos,
      adicionais: adicionaisEscolhidos,
      valorTotal: valorFinalItem
    });

    this.salvarCarrinhoLocal();
    this.fecharModalProduto();
    this.abrirCarrinho();
  },

  removerDoCarrinho(uid) {
    this.carrinho = this.carrinho.filter(item => item.uid !== uid);
    this.salvarCarrinhoLocal();
    this.atualizarCarrinhoUI();
  },

  mostrarErroCarrinho(mensagem) {
    const acaoFlutuante = document.getElementById('acao-flutuante-carrinho');
    if (!acaoFlutuante) return;

    let erroEl = document.getElementById('erro-validacao-carrinho');
    if (!erroEl) {
      erroEl = document.createElement('div');
      erroEl.id = 'erro-validacao-carrinho';
      erroEl.className = 'erro-validacao-carrinho';
      acaoFlutuante.insertBefore(erroEl, acaoFlutuante.firstChild);
    }

    erroEl.textContent = mensagem;
    erroEl.style.display = 'block';
  },

  limparErroCarrinho() {
    const erroEl = document.getElementById('erro-validacao-carrinho');
    if (erroEl) {
      erroEl.textContent = '';
      erroEl.style.display = 'none';
    }
  },

  atualizarCarrinhoUI() {
    const badge = document.getElementById('badge-carrinho');
    if (badge) badge.textContent = this.carrinho.length;

    const lista = document.getElementById('itens-carrinho-lista');
    const formEntrega = document.getElementById('form-entrega-carrinho');
    const acaoFlutuante = document.getElementById('acao-flutuante-carrinho');
    const drawer = document.getElementById('drawer-carrinho');
    const carrinhoAberto = drawer ? drawer.classList.contains('aberto') : false;

    if (!lista) return;
    lista.innerHTML = '';

    if (this.carrinho.length === 0) {
      this.limparErroCarrinho();
      lista.innerHTML = '<p style="text-align:center; color:var(--cor-texto-suave); margin-top:30px;">Seu carrinho está vazio.</p>';
      if (formEntrega) formEntrega.style.display = 'none';
      if (acaoFlutuante) acaoFlutuante.style.display = 'none';
      const totalEl = document.getElementById('carrinho-total-geral');
      if (totalEl) totalEl.textContent = 'R$ 0,00';
      return;
    }

    if (formEntrega) formEntrega.style.display = 'block';
    if (acaoFlutuante) {
      acaoFlutuante.style.display = carrinhoAberto ? 'block' : 'none';
    }

    let totalGeral = 0;

    this.carrinho.forEach(item => {
      totalGeral += item.valorTotal;
      const div = document.createElement('div');
      div.className = 'item-carrinho';

      const addsTexto = item.adicionais.length > 0
        ? item.adicionais.map(a => `${a.nome} (+${this.formatarMoeda(a.valor)})`).join(', ')
        : 'Nenhum';

      const itensTexto = item.subprodutos.length > 0
        ? item.subprodutos.join(', ')
        : 'Padrão da cesta';

      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <strong>${Seguranca.sanitizarTexto(item.produtoNome)}</strong>
          <button type="button" onclick="Vitrine.removerDoCarrinho(${item.uid})" style="background:none; border:none; color:var(--cor-erro); font-weight:700; cursor:pointer;">Remover</button>
        </div>
        <div class="item-carrinho-detalhes">
          <div><strong>Balão:</strong> ${Seguranca.sanitizarTexto(item.balao)}</div>
          <div><strong>Itens:</strong> ${Seguranca.sanitizarTexto(itensTexto)}</div>
          <div><strong>Adicionais:</strong> ${Seguranca.sanitizarTexto(addsTexto)}</div>
        </div>
        <div style="font-weight:900; color:var(--cor-primaria);">${this.formatarMoeda(item.valorTotal)}</div>
      `;
      lista.appendChild(div);
    });

    const totalGeralEl = document.getElementById('carrinho-total-geral');
    if (totalGeralEl) totalGeralEl.textContent = this.formatarMoeda(totalGeral);
  },

  abrirCarrinho() {
    const drawer = document.getElementById('drawer-carrinho');
    if (drawer) drawer.classList.add('aberto');
    this.atualizarCarrinhoUI();
    document.body.style.overflow = 'hidden';
  },

  fecharCarrinho() {
    const drawer = document.getElementById('drawer-carrinho');
    if (drawer) drawer.classList.remove('aberto');
    this.limparErroCarrinho();
    const acaoFlutuante = document.getElementById('acao-flutuante-carrinho');
    if (acaoFlutuante) acaoFlutuante.style.display = 'none';
    document.body.style.overflow = '';
  },

  finalizarPedidoWhatsApp() {
    if (this.carrinho.length === 0) {
      this.mostrarErroCarrinho('Adicione pelo menos uma cesta ao carrinho antes de finalizar.');
      return;
    }

    const recebedorInput = document.getElementById('pedido-recebedor');
    const enderecoInput = document.getElementById('pedido-endereco');
    const pagamentoInput = document.getElementById('pedido-pagamento');

    const recebedor = recebedorInput ? recebedorInput.value.trim() : '';
    const endereco = enderecoInput ? enderecoInput.value.trim() : '';
    const pagamento = pagamentoInput ? pagamentoInput.value : 'PIX';

    if (!recebedor || !endereco) {
      this.mostrarErroCarrinho('Preencha o nome de quem vai receber e o endereço de entrega.');
      if (!recebedor && recebedorInput) recebedorInput.focus();
      else if (enderecoInput) enderecoInput.focus();
      return;
    }

    this.limparErroCarrinho();

    let mensagem = `*NOVO PEDIDO - MIMUS CESTARIA*\n\n`;
    let totalGeral = 0;

    this.carrinho.forEach((item, index) => {
      totalGeral += item.valorTotal;
      mensagem += `*${index + 1}. ${item.produtoNome}* - ${this.formatarMoeda(item.valorTotal)}\n`;
      mensagem += `• Balão: ${item.balao}\n`;
      if (item.subprodutos.length > 0) {
        mensagem += `• Itens: ${item.subprodutos.join(', ')}\n`;
      }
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

    const whatsappNumero = this.obterWhatsappAtivo();
    const url = `https://wa.me/${whatsappNumero}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank', 'noopener');
    this.limparCarrinhoAposEnvio();
  }
};

document.addEventListener('DOMContentLoaded', () => Vitrine.iniciar());
