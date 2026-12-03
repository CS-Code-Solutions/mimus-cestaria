const CONFIG_LOJA = {
  nome: 'Mimus Cestaria',
  whatsapp: '5551982823861', // Número padrão com DDI + DDD (pode ser alterado pelo painel)
  logoUrl: 'ico1.png', // Logotipo oficial
  intervaloCarrosselMs: 4500, // Tempo de troca automática do banner (em ms)
  bannerTitulo: 'Presentes afetivos montados com carinho',
  bannerSubtitulo: 'Escolha sua cesta, personalize o balão, os itens internos e envie seu pedido direto pelo WhatsApp.'
};

const CHAVE_DB = 'mimus_cestaria_db_v2';
const CHAVE_WHATSAPP_LOCAL = 'mimus_whatsapp_numero';

// Dados iniciais de exemplo para a vitrine já abrir funcional
const DADOS_INICIAIS = {
  config: {
    whatsapp: CONFIG_LOJA.whatsapp
  },
  banners: [
    {
      id: 'ban_1',
      nome: 'Cestas Especiais de Destaque',
      imagemUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1350&q=80'
    },
    {
      id: 'ban_2',
      nome: 'Manhãs e Tardes com Afeto',
      imagemUrl: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1350&q=80'
    }
  ],
  categorias: [
    { id: 'cat_1', nome: 'Café da Manhã' },
    { id: 'cat_2', nome: 'Românticas' },
    { id: 'cat_3', nome: 'Aniversário' }
  ],
  subprodutos: [
    { id: 'sub_1', nome: 'Suco de Laranja Integral 300ml' },
    { id: 'sub_2', nome: 'Suco de Uva Integral 300ml' },
    { id: 'sub_3', nome: 'Achocolatado Cremoso 200ml' },
    { id: 'sub_4', nome: 'Croissant Amanteigado' },
    { id: 'sub_5', nome: 'Pão de Queijo Artesanal (4 un)' },
    { id: 'sub_6', nome: 'Bolo Caseiro Mini (Chocolate)' },
    { id: 'sub_7', nome: 'Bolo Caseiro Mini (Cenoura)' }
  ],
  adicionais: [
    { id: 'add_1', nome: 'Urso de Pelúcia Pequeno', valor: 35.00 },
    { id: 'add_2', nome: 'Caixa de Ferrero Rocher (8 un)', valor: 28.00 },
    { id: 'add_3', nome: 'Cartão Personalizado com Foto', valor: 12.00 },
    { id: 'add_4', nome: 'Caneca de Porcelana Temática', valor: 32.00 }
  ],
  baloes: [
    'Balão Bubble Transparente com Confete Dourado',
    'Balão Metalizado Coração Vermelho',
    'Balão Metalizado Parabéns Rose Gold',
    'Sem Balão'
  ],
  produtos: [
    {
      id: 'prod_1',
      nome: 'Cesta Despertar Especial',
      categoriaId: 'cat_1',
      descricao: 'Cesta artesanal decorada com laço de cetim, acompanha bebida, salgado assado e doce caseiro.',
      preco: 149.90,
      imagemUrl: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=800&q=80',
      disponivel: true,
      balaoPadrao: 'Balão Bubble Transparente com Confete Dourado',
      subprodutosIds: ['sub_1', 'sub_4', 'sub_6'],
      subprodutosTrocaIds: ['sub_1', 'sub_2', 'sub_3', 'sub_4', 'sub_5', 'sub_6', 'sub_7'],
      adicionaisIds: ['add_1', 'add_2', 'add_3', 'add_4']
    }
  ]
};

/**
 * CAMADA DE ABSTRAÇÃO DE BANCO DE DADOS
 * Mantém sincronização entre localStorage e a estrutura de dados (config.whatsapp),
 * permitindo migrar para Firestore/API mantendo o mesmo formato de retorno.
 */
const BancoDados = {
  _limparNumero(numero) {
    return String(numero || '').replace(/\D/g, '');
  },

  _carregar() {
    const salvo = localStorage.getItem(CHAVE_DB);
    const wppLocal = this._limparNumero(localStorage.getItem(CHAVE_WHATSAPP_LOCAL));

    if (!salvo) {
      const inicial = JSON.parse(JSON.stringify(DADOS_INICIAIS));
      inicial.config = {
        whatsapp: wppLocal || this._limparNumero(CONFIG_LOJA.whatsapp)
      };
      localStorage.setItem(CHAVE_DB, JSON.stringify(inicial));
      if (inicial.config.whatsapp) {
        localStorage.setItem(CHAVE_WHATSAPP_LOCAL, inicial.config.whatsapp);
      }
      return inicial;
    }

    const parsed = JSON.parse(salvo);
    if (!Array.isArray(parsed.banners)) {
      parsed.banners = JSON.parse(JSON.stringify(DADOS_INICIAIS.banners));
    }

    const wppDb = parsed.config && parsed.config.whatsapp
      ? this._limparNumero(parsed.config.whatsapp)
      : '';
    const wppAtivo = wppLocal || wppDb || this._limparNumero(CONFIG_LOJA.whatsapp);

    parsed.config = Object.assign({}, parsed.config || {}, { whatsapp: wppAtivo });
    if (wppAtivo) {
      localStorage.setItem(CHAVE_WHATSAPP_LOCAL, wppAtivo);
    }

    return parsed;
  },

  _salvar(dados) {
    const wppAtivo = dados.config && dados.config.whatsapp
      ? this._limparNumero(dados.config.whatsapp)
      : this._limparNumero(localStorage.getItem(CHAVE_WHATSAPP_LOCAL) || CONFIG_LOJA.whatsapp);

    dados.config = Object.assign({}, dados.config || {}, { whatsapp: wppAtivo });
    localStorage.setItem(CHAVE_DB, JSON.stringify(dados));
    if (wppAtivo) {
      localStorage.setItem(CHAVE_WHATSAPP_LOCAL, wppAtivo);
    }
  },

  obterWhatsapp() {
    const db = this._carregar();
    return this._limparNumero(
      localStorage.getItem(CHAVE_WHATSAPP_LOCAL) ||
      (db.config && db.config.whatsapp) ||
      CONFIG_LOJA.whatsapp
    );
  },

  async salvarWhatsapp(numero) {
    const limpo = this._limparNumero(numero);
    const db = this._carregar();
    db.config = Object.assign({}, db.config || {}, { whatsapp: limpo });
    this._salvar(db);
    return limpo;
  },

  async listarTudo() {
    return this._carregar();
  },

  async salvarBanner(banner) {
    const db = this._carregar();
    if (banner.id) {
      const idx = db.banners.findIndex(b => b.id === banner.id);
      if (idx !== -1) db.banners[idx] = banner;
    } else {
      banner.id = 'ban_' + Date.now();
      db.banners.push(banner);
    }
    this._salvar(db);
  },

  async excluirBanner(id) {
    const db = this._carregar();
    db.banners = db.banners.filter(b => b.id !== id);
    this._salvar(db);
  },

  async salvarCategoria(nome) {
    const db = this._carregar();
    db.categorias.push({ id: 'cat_' + Date.now(), nome });
    this._salvar(db);
  },

  async excluirCategoria(id) {
    const db = this._carregar();
    db.categorias = db.categorias.filter(c => c.id !== id);
    this._salvar(db);
  },

  async salvarSubproduto(nome) {
    const db = this._carregar();
    db.subprodutos.push({ id: 'sub_' + Date.now(), nome });
    this._salvar(db);
  },

  async excluirSubproduto(id) {
    const db = this._carregar();
    db.subprodutos = db.subprodutos.filter(s => s.id !== id);
    this._salvar(db);
  },

  async salvarAdicional(nome, valor) {
    const db = this._carregar();
    db.adicionais.push({
      id: 'add_' + Date.now(),
      nome,
      valor: parseFloat(valor)
    });
    this._salvar(db);
  },

  async excluirAdicional(id) {
    const db = this._carregar();
    db.adicionais = db.adicionais.filter(a => a.id !== id);
    this._salvar(db);
  },

  async salvarProduto(produto) {
    const db = this._carregar();
    if (produto.id) {
      const idx = db.produtos.findIndex(p => p.id === produto.id);
      if (idx !== -1) db.produtos[idx] = produto;
    } else {
      produto.id = 'prod_' + Date.now();
      db.produtos.push(produto);
    }
    this._salvar(db);
  },

  async alternarDisponibilidade(id) {
    const db = this._carregar();
    const prod = db.produtos.find(p => p.id === id);
    if (prod) {
      prod.disponivel = !prod.disponivel;
      this._salvar(db);
    }
  },

  async excluirProduto(id) {
    const db = this._carregar();
    db.produtos = db.produtos.filter(p => p.id !== id);
    this._salvar(db);
  }
};
