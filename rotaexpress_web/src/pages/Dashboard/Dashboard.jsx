import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './Dashboard.css';

const socket = io('http://127.0.0.1:3000');

export default function Dashboard() {
  const [pedidos, setPedidos] = useState([]);
  
  // Um contador para forçar o React a buscar os dados do banco sempre que o socket avisar
  const [atualizarSinal, setAtualizarSinal] = useState(0);

  // Estados para os inputs do formulário real de pedidos
  const [enderecoColeta, setEnderecoColeta] = useState("Endereço do Nosso Restaurante, 500");
  const [enderecoEntrega, setEnderecoEntrega] = useState("");
  const [valorEntrega, setValorEntrega] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");

  // 1. Esse useEffect cuida de buscar os dados do banco quando a tela abre, o sinal muda OU pelo tempo de segurança (polling)
  useEffect(() => {
    const buscarPedidosDoBanco = async () => {
      try {
        const resposta = await fetch('http://127.0.0.1:3000/pedidos');
        const dados = await resposta.json();
        setPedidos(dados.filter(p => p.status !== 'concluido_pelo_restaurante'));
      } catch (erro) {
        console.error("Erro ao buscar pedidos do banco:", erro);
      }
    };

    // Busca imediatamente
    buscarPedidosDoBanco();

    // 🔥 GATILHO DE SEGURANÇA (Polling): Se o Socket falhar/desconectar, busca no banco a cada 3 segundos sozinho
    const intervaloSeguranca = setInterval(() => {
      buscarPedidosDoBanco();
    }, 3000);

    // Limpa o timer para não sobrecarregar a memória
    return () => clearInterval(intervaloSeguranca);
  }, [atualizarSinal]);

  // 2. Esse useEffect cuida APENAS das conexões do Socket (evita clonar ouvintes e corrige o F5)
  useEffect(() => {
    socket.on('connect', () => {
      console.log('✅ Conectado ao servidor Socket.IO! ID:', socket.id);
    });

    // Quando o motoboy aceita ou finaliza, mudamos o sinal. 
    socket.on('atualizarPainelRestaurante', () => {
      console.log("Aviso do motoboy recebido via Socket! Atualizando tela do restaurante...");
      setAtualizarSinal(prev => prev + 1);
    });

    socket.on('statusAtualizado', (data) => {
      console.log("Status atualizado recebido via socket:", data);
      setAtualizarSinal(prev => prev + 1);
    });

    socket.on('pedidoConcluido', (data) => {
      console.log("Pedido concluído recebido via socket:", data);
      setAtualizarSinal(prev => prev + 1);
    });

    socket.on('localizacaoAtualizada', (data) => {
      console.log(`📍 Motoboy do pedido ${data.pedidoId} se mexeu:`, data.latitude, data.longitude);
    });

    return () => {
      socket.off('connect');
      socket.off('atualizarPainelRestaurante');
      socket.off('statusAtualizado');
      socket.off('pedidoConcluido');
      socket.off('localizacaoAtualizada');
    };
  }, []);

  // 3. CRIA O PEDIDO COM OS DADOS REAIS DO FORMULÁRIO
  const criarNovoPedidoEEnviar = async (e) => {
    e.preventDefault(); 

    if (!enderecoEntrega || !valorEntrega || !clienteTelefone) {
      alert("Por favor, preencha todos os campos do pedido!");
      return;
    }

    try {
      const resposta = await fetch('http://127.0.0.1:3000/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurante_id: 1, 
          endereco_coleta: enderecoColeta,
          endereco_entrega: enderecoEntrega,
          valor_entrega: parseFloat(valorEntrega).toFixed(2),
          cliente_telefone: clienteTelefone
        })
      });

      if (resposta.ok) {
        const novoPedido = await resposta.json();
        
        // Adiciona na tela e incrementa o sinal para garantir sincronia total
        setPedidos(pedidosAtuais => [{ ...novoPedido, status: 'disponivel' }, ...pedidosAtuais]);
        setAtualizarSinal(prev => prev + 1);

        setEnderecoEntrega("");
        setValorEntrega("");
        setClienteTelefone("");

        socket.emit('entrarPedido', novoPedido.id);
      }
    } catch (erro) {
      console.error("Erro ao salvar pedido no backend:", erro);
    }
  };

  // 4. Ação real do restaurante que sincroniza com a API do backend
  const arquivarPedidoRestaurante = async (id) => {
    try {
      const resposta = await fetch(`http://127.0.0.1:3000/pedidos/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'concluido_pelo_restaurante' })
      });

      if (resposta.ok) {
        setPedidos(pedidosAtuais => pedidosAtuais.filter(p => p.id !== id));
        socket.emit('statusPedido', { pedidoId: id, status: 'concluido_pelo_restaurante' });
        setAtualizarSinal(prev => prev + 1);
      }
    } catch (erro) {
      console.error("Erro ao arquivar pedido no backend:", erro);
    }
  };

  // Função para copiar o link de rastreio para o WhatsApp
  const copiarLinkRastreio = (trackingToken) => {
    if (!trackingToken) {
      alert("Erro: Este pedido não tem um token de rastreio.");
      return;
    }

    const linkAcompanhamento = `http://127.0.0.1:3000/acompanhar/${trackingToken}`;

    navigator.clipboard.writeText(linkAcompanhamento).then(() => {
      alert("✅ Link copiado com sucesso!\n\nAgora é só colar no WhatsApp do cliente.");
    }).catch(err => {
      console.error("Erro ao copiar o link: ", err);
      alert("Não foi possível copiar automaticamente. O link é:\n" + linkAcompanhamento);
    });
  };

  return (
    <div className="dash-container">
      <header className="dash-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '15px' }}>
        <div className="dash-logo" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>RotaEXPRESS 📱 <span style={{ fontSize: '14px', fontWeight: 'normal', color: '#64748b' }}>| Painel do Restaurante</span></h2>
          <span>Controle de Entregas</span>
        </div>

        {/* FORMULÁRIO DE PEDIDOS REAIS */}
        <form onSubmit={criarNovoPedidoEEnviar} style={{
          display: 'flex', flexWrap: 'wrap', gap: '10px',
          backgroundColor: '#f8fafc', padding: '15px',
          borderRadius: '8px', border: '1px solid #e2e8f0'
        }}>
          <input 
            type="text" 
            placeholder="Endereço de Coleta (Restaurante)" 
            value={enderecoColeta}
            onChange={(e) => setEnderecoColeta(e.target.value)}
            style={{ flex: '1 1 200px', padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
          <input 
            type="text" 
            placeholder="Endereço de Entrega (Cliente)" 
            value={enderecoEntrega}
            onChange={(e) => setEnderecoEntrega(e.target.value)}
            style={{ flex: '2 1 300px', padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
          <input 
            type="number" 
            step="0.01"
            placeholder="Valor (R$)" 
            value={valorEntrega}
            onChange={(e) => setValorEntrega(e.target.value)}
            style={{ flex: '1 1 120px', padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
          <input 
            type="text" 
            placeholder="Tel Cliente" 
            value={clienteTelefone}
            onChange={(e) => setClienteTelefone(e.target.value)}
            style={{ flex: '1 1 150px', padding: '8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}
          />
          <button type="submit" className="btn-novo" style={{ margin: 0, height: '38px' }}>
             Lançar Pedido Real
          </button>
        </form>
      </header>

      <main className="dash-content">
        
        {/* COLUNA 1: Buscando Motoboy */}
        <div className="dash-section">
          <h3>⏳ Buscando Motoboy ({pedidos.filter(p => p.status === 'disponivel').length})</h3>
          <div className="list-wrapper">
            {pedidos.filter(p => p.status === 'disponivel').map(p => (
              <div key={p.id} className="order-card card-searching">
                <div className="order-info">
                  <h4>Pedido #{p.id}</h4>
                  <p>🏬 <strong>Coleta:</strong> {p.endereco_coleta}</p>
                  <p>📍 <strong>Entrega:</strong> {p.endereco_entrega}</p>
                  <p>📞 <strong>Tel:</strong> {p.cliente_telefone}</p>
                  <p>💵 Taxa: <span className="price-tag">R$ {Number(p.valor_entrega).toFixed(2)}</span></p>
                  
                  <button onClick={() => copiarLinkRastreio(p.tracking_token)} style={{ marginTop: '10px', backgroundColor: '#e2e8f0', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: '#334155' }}>
                    📋 Copiar Link do Cliente
                  </button>

                  <div className="searching-status" style={{ marginTop: '10px' }}>
                    <div className="spinner-mini"></div>
                    <span>Aguardando aceite do entregador...</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COLUNA 2: Entregas na Rua */}
        <div className="dash-section">
          <h3>🏍️ Entregas na Rua ({pedidos.filter(p => p.status === 'aceito' || p.status === 'entregue').length})</h3>
          <div className="list-wrapper">
            {pedidos.filter(p => p.status === 'aceito' || p.status === 'entregue').map(p => (
              <div key={p.id} className={`order-card card-active ${p.status === 'entregue' ? 'order-success-border' : ''}`}>
                <div className="order-info">
                  <h4>Pedido #{p.id} {p.status === 'entregue' && '🎉'}</h4>
                  <p>📍 <strong>Entrega:</strong> {p.endereco_entrega}</p>
                  <p>💵 Taxa Motoboy: R$ {Number(p.valor_entrega).toFixed(2)}</p>
                  
                  {p.status === 'aceito' && (
                    <>
                      <div className="tracking-status" style={{ marginBottom: '10px' }}>
                        <span className="pulse-dot"></span>
                        <span>Rastreando Motoboy via satélite...</span>
                      </div>
                      <button onClick={() => copiarLinkRastreio(p.tracking_token)} style={{ backgroundColor: '#e2e8f0', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', color: '#334155' }}>
                        📋 Reenviar Link do Cliente
                      </button>
                    </>
                  )}

                  {p.status === 'entregue' && (
                    <div style={{ marginTop: '10px' }}>
                      <p style={{ color: '#16a34a', fontWeight: 'bold', fontSize: '13px', margin: '0 0 8px 0' }}>
                        ✓ Código validado pelo motoboy (Final de {p.cliente_telefone})!
                      </p>
                      <button onClick={() => arquivarPedidoRestaurante(p.id)} className="btn-archive" style={{ backgroundColor: '#1e293b', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '11px' }}>
                        🗄️ OK, Finalizar e Sumir
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
}