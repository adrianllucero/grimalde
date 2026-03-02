const usuarioFixo = {
  email: "admin",
  senha: "12345"
};

document.getElementById("btnLogin").addEventListener("click", function() {

  const email = document.getElementById("email").value;
  const senha = document.getElementById("password").value;

  if (email === usuarioFixo.email && senha === usuarioFixo.senha) {
    
    localStorage.setItem("logado", "true");
    window.location.href = "app.html";

  } else {
    alert("Usuário ou senha incorretos");
  }

});

lucide.createIcons();