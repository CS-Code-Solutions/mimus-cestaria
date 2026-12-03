  atualizarCarrinhoUI() {
    document.getElementById('badge-carrinho').textContent = this.carrinho.length;
    const lista = document.getElementById('itens-carrinho-lista');
    const formEntrega = document.getElementById('form-entrega-carrinho');
    const acaoFlutuante = document.getElementById('acao-flutuante-carrinho');
    const carrinhoAberto = document.getElementById('drawer-carrinho').classList.contains('aberto');
    lista.innerHTML = '';

    if (this.carrinho.length === 0) {
      lista.innerHTML = '<p style="text-align:center; color:var(--cor-texto-suave); margin-top:30px;">Seu carrinho está vazio.</p>';
      formEntrega.style.display = 'none';
      if (acaoFlutuante) acaoFlutuante.style.display = 'none';
      document.getElementById('carrinho-total-geral').textContent = 'R$ 0,00';
      return;
    }

    formEntrega.style.display = 'block';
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

      div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <strong>${Seguranca.sanitizarTexto(item.produtoNome)}</strong>
          <button type="button" onclick="Vitrine.removerDoCarrinho(${item.uid})" style="background:none; border:none; color:var(--cor-erro); font-weight:700; cursor:pointer;">Remover</button>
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
    document.getElementById('drawer-carrinho').classList.add('aberto');
    this.atualizarCarrinhoUI();
    document.body.style.overflow = 'hidden';
  },

  fecharCarrinho() {
    document.getElementById('drawer-carrinho').classList.remove('aberto');
    const acaoFlutuante = document.getElementById('acao-flutuante-carrinho');
    if (acaoFlutuante) acaoFlutuante.style.display = 'none';
    document.body.style.overflow = '';
  },
