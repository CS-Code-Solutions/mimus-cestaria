// Credenciais provisórias para teste local; na migração Firebase, substituir por signInWithEmailAndPassword
const CREDENCIAIS_LOCAIS = {
  usuario: 'admin@mimuncestaria.com',
  senha: 'Mimun@2026'
};

document.getElementById('form-login').addEventListener('submit', (e) => {
  e.preventDefault();
  const user = document.getElementById('login-usuario').value.trim();
  const pass = document.getElementById('login-senha').value;
  const erroEl = document.getElementById('msg-erro-login');

  if (user === CREDENCIAIS_LOCAIS.usuario && pass === CREDENCIAIS_LOCAIS.senha) {
    sessionStorage.setItem('mc_admin_token', 'sessao_ativa_' + Date.now());
    window.location.href = 'gestao-mc72k.html';
  } else {
    erroEl.textContent = 'Credenciais inválidas. Verifique e tente novamente.';
    erroEl.style.display = 'block';
  }
});
