const Seguranca = {
  sanitizarTexto(texto) {
    if (texto === null || texto === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(texto);
    return div.innerHTML;
  },

  validarImagemSrc(src) {
    if (!src || typeof src !== 'string') return false;
    const limpo = src.trim();
    if (limpo.startsWith('data:image/jpeg') || limpo.startsWith('data:image/webp') || limpo.startsWith('data:image/png')) {
      return true;
    }
    try {
      const parsed = new URL(limpo, window.location.origin);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
      return false;
    }
  },

  /**
   * Redimensiona e compacta qualquer imagem enviada pelo usuário antes de salvar
   * @param {File} arquivo
   * @param {number} maxLargura
   * @param {number} qualidade (0.1 a 1.0)
   * @returns {Promise<{ dataUrl: string, tamanhoKb: number, largura: number, altura: number }>}
   */
  comprimirImagemArquivo(arquivo, maxLargura = 900, qualidade = 0.72) {
    return new Promise((resolve, reject) => {
      if (!arquivo || !arquivo.type.startsWith('image/')) {
        reject(new Error('Selecione um arquivo de imagem válido.'));
        return;
      }

      const leitor = new FileReader();
      leitor.onload = (evento) => {
        const img = new Image();
        img.onload = () => {
          let largura = img.width;
          let altura = img.height;

          if (largura > maxLargura) {
            altura = Math.round((altura * maxLargura) / largura);
            largura = maxLargura;
          }

          const canvas = document.createElement('canvas');
          canvas.width = largura;
          canvas.height = altura;

          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, largura, altura);
          ctx.drawImage(img, 0, 0, largura, altura);

          // Compacta em JPEG para manter tamanho leve no armazenamento
          const dataUrl = canvas.toDataURL('image/jpeg', qualidade);
          const bytesAprox = Math.round((dataUrl.length * 3) / 4);
          const tamanhoKb = Math.max(1, Math.round(bytesAprox / 1024));

          resolve({ dataUrl, tamanhoKb, largura, altura });
        };
        img.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
        img.src = evento.target.result;
      };
      leitor.onerror = () => reject(new Error('Erro ao abrir o arquivo.'));
      leitor.readAsDataURL(arquivo);
    });
  },

  iniciarProtecaoInterface() {
    document.addEventListener('contextmenu', (e) => {
      if (e.target.tagName === 'IMG') e.preventDefault();
    });
    document.addEventListener('dragstart', (e) => {
      if (e.target.tagName === 'IMG') e.preventDefault();
    });
  },

  verificarSessaoAdmin() {
    const token = sessionStorage.getItem('mc_admin_token');
    if (!token) {
      window.location.href = 'acesso-mc94x.html';
    }
  }
};

Seguranca.iniciarProtecaoInterface();
