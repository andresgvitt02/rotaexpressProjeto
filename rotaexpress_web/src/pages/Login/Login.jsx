import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: ''
  });

  // Atualiza os dados do formulário conforme o usuário digita
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Função disparada ao clicar no botão (tanto Login quanto Cadastro)
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLogin) {
      // --- FLUXO DE LOGIN ---
      try {
        const resposta = await fetch('http://127.0.0.1:3000/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            senha: formData.senha
          })
        });

        const dados = await resposta.json();

        if (resposta.ok) {
          console.log("Login aprovado!", dados);
          navigate('/dashboard'); 
        } else {
          alert(dados.message || "Erro ao fazer login. Verifique seus dados.");
        }
      } catch (erro) {
        console.error("Erro no login:", erro);
        alert("Não foi possível conectar ao servidor.");
      }

    } else {
      // --- FLUXO DE CADASTRO ---
      try {
        const resposta = await fetch('http://127.0.0.1:3000/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome: formData.nome,
            email: formData.email,
            senha: formData.senha,
            tipo: 'restaurante' // Enviando o tipo que o seu Node espera!
          })
        });

        const dados = await resposta.json();

        if (resposta.ok) {
          alert("Conta criada com sucesso! 🎉 Agora faça o seu login.");
          setIsLogin(true); // Joga o usuário de volta para a tela de Login
          // Limpa o campo de nome do formulário
          setFormData({ nome: '', email: formData.email, senha: '' });
        } else {
          alert(dados.message || dados.error || "Erro ao criar conta.");
        }
      } catch (erro) {
        console.error("Erro no cadastro:", erro);
        alert("Não foi possível conectar ao servidor.");
      }
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        
        <h1 className="login-title">RotaEXPRESS</h1>
        <p className="login-subtitle">Portal do Restaurante</p>

        <form onSubmit={handleSubmit}>
          
          {/* Campo de Nome (Aparece apenas se for Cadastro) */}
          {!isLogin && (
            <div className="form-group">
              <svg className="form-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
              </svg>
              <input 
                type="text" 
                name="nome"
                className="form-input" 
                placeholder="Nome do Restaurante" 
                value={formData.nome}
                onChange={handleChange}
                required={!isLogin}
              />
            </div>
          )}

          {/* Campo de E-mail */}
          <div className="form-group">
            <svg className="form-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
            </svg>
            <input 
              type="email" 
              name="email"
              className="form-input" 
              placeholder="Email" 
              value={formData.email}
              onChange={handleChange}
              required 
            />
          </div>

          {/* Campo de Senha */}
          <div className="form-group">
            <svg className="form-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
            <input 
              type="password" 
              name="senha"
              className="form-input" 
              placeholder="Senha" 
              value={formData.senha}
              onChange={handleChange}
              required 
            />
          </div>

          <button type="submit" className="btn-primary">
            {isLogin ? 'Entrar' : 'Criar Conta'}
          </button>
        </form>

        {/* Botão para alternar entre Login e Cadastro */}
        <span 
          className="toggle-link" 
          onClick={() => setIsLogin(!isLogin)}
        >
          {isLogin ? 'Não tem conta? Cadastre-se' : 'Já possui conta? Faça o login'}
        </span>

      </div>
    </div>
  );
}