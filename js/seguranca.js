// Bloqueio básico contra cópia/inspeção casual na vitrine e sanitização XSS
const Seguranca = {
  sanitizarTexto(texto) {
    if (texto === null || texto === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(texto);
    return div.innerHTML;
  },

  validarUrlImagem(url) {
    if (!url) return false;
    // Bloqueia explicitamente Base64 para não sobrecarregar o banco
    if (url.trim().toLowerCase().startsWith('data:image')) {
      return false;
    }
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
      return false;
    }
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
