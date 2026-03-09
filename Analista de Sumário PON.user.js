// ==UserScript==
// @name         Analista de Sumário PON (Com Filtro e Sinais) - GEGNET
// @namespace    http://tampermonkey.net/analista-sumario
// @version      4.0
// @author       S@muel Luiz 
// @description  Scroll cirúrgico, filtro de CTO e extração de Maior/Menor Sinal com Variação.
// @match        *://autoisp.gegnet.com.br/*
// @match        *://autoisp.alt.com.br/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const LIMITE_ATENUADO = -27.05; 

    const delay = ms => new Promise(res => setTimeout(res, ms));

  
    function mostrarRelatorio(dados, ctoAlvo) {
        const relatorioAntigo = document.getElementById('pop-up-relatorio-gpon');
        if (relatorioAntigo) relatorioAntigo.remove();

        const overlay = document.createElement('div');
        overlay.id = 'pop-up-relatorio-gpon';
        overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0,0,0,0.85); z-index: 9999999; display: flex; align-items: center; justify-content: center; font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif;';

        let corStatus = '#28a745';
        let msgStatus = '✅ Rede Estável';
        if (dados.loss >= 2) {
            corStatus = '#dc3545';
            msgStatus = '🚨 Possível Massiva de LOSS';
        } else if (dados.atenuadas >= 2) {
            corStatus = '#ff8c00';
            msgStatus = '⚠️ Múltiplas Atenuações';
        }

        let tituloLocal = ctoAlvo ? `Diagnóstico: CTO ${ctoAlvo.toUpperCase()}` : 'Diagnóstico: PON Completa';

       
        let maxSinalTxt = dados.maxSinal !== -999 ? `${dados.maxSinal} dBm` : 'N/A';
        let minSinalTxt = dados.minSinal !== 999 ? `${dados.minSinal} dBm` : 'N/A';
        let variacaoTxt = (dados.maxSinal !== -999 && dados.minSinal !== 999) ? `${(dados.maxSinal - dados.minSinal).toFixed(2)} dB` : 'N/A';

        const card = document.createElement('div');
        card.style.cssText = 'background: white; border-radius: 12px; width: 480px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); overflow: hidden; animation: slideIn 0.3s ease-out; position: relative;';

        card.innerHTML = `
            <style>
                @keyframes slideIn { from { transform: translateY(-30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .rel-row { display: flex; justify-content: space-between; padding: 10px 20px; border-bottom: 1px solid #eee; font-size: 15px; }
                .rel-row:last-child { border-bottom: none; }
                .rel-label { font-weight: bold; color: #555; }
                .rel-val-ok { color: #28a745; font-weight: bold; }
                .rel-val-warn { color: #ff8c00; font-weight: bold; }
                .rel-val-crit { color: #dc3545; font-weight: bold; }
                .rel-val-info { color: #0056b3; font-weight: bold; }
                .rel-btn-close { position: absolute; top: 15px; right: 15px; cursor: pointer; background: none; border: none; font-size: 24px; color: white; line-height: 1; transition: color 0.2s; }
                .rel-btn-close:hover { color: #ccc; }
                .sessao-titulo { background: #f1f3f5; padding: 6px 20px; font-size: 13px; font-weight: bold; color: #666; text-transform: uppercase; border-bottom: 1px solid #ddd; border-top: 1px solid #ddd; }
            </style>

            <div style="background: ${corStatus}; color: white; padding: 20px; text-align: center; position: relative;">
                <button class="rel-btn-close" id="btn-fechar-relatorio">&times;</button>
                <h2 style="margin: 0 0 10px 0; font-size: 20px;">${tituloLocal}</h2>
                <div style="font-size: 16px; font-weight: bold; background: rgba(255,255,255,0.2); padding: 5px 15px; border-radius: 20px; display: inline-block;">${msgStatus}</div>
            </div>

            <div class="sessao-titulo">📊 Resumo de Clientes</div>
            <div style="padding: 5px 0;">
                <div class="rel-row">
                    <span class="rel-label">Total Analisado:</span>
                    <span style="font-weight: bold; color: #333;">${dados.total} ONUs</span>
                </div>
                <div class="rel-row">
                    <span class="rel-label">✅ Sinais OK:</span>
                    <span class="rel-val-ok">${dados.ok}</span>
                </div>
                <div class="rel-row">
                    <span class="rel-label">⚠️ Atenuadas (< ${LIMITE_ATENUADO}):</span>
                    <span class="rel-val-warn">${dados.atenuadas}</span>
                </div>
                <div class="rel-row" style="background: #fff5f5;">
                    <span class="rel-label">🚨 Offline (LOSS/Down):</span>
                    <span class="rel-val-crit">${dados.loss}</span>
                </div>
            </div>

            <div class="sessao-titulo">📈 Estatísticas de Potência (RX)</div>
            <div style="padding: 5px 0;">
                <div class="rel-row">
                    <span class="rel-label">⬆️ Maior Sinal (Melhor):</span>
                    <span class="rel-val-info">${maxSinalTxt}</span>
                </div>
                <div class="rel-row">
                    <span class="rel-label">⬇️ Menor Sinal (Pior):</span>
                    <span class="rel-val-warn">${minSinalTxt}</span>
                </div>
                <div class="rel-row" style="background: #f8f9fa;">
                    <span class="rel-label">⚖️ Variação na Caixa (Delta):</span>
                    <span style="font-weight: bold; color: #333;">${variacaoTxt}</span>
                </div>
            </div>

            <div style="padding: 15px 20px; background: #f8f9fa; border-top: 1px solid #eee; text-align: center;">
                <button id="btn-ok-relatorio" style="background: #007bff; color: white; border: none; padding: 10px 30px; font-size: 16px; border-radius: 6px; cursor: pointer; font-weight: bold; transition: background 0.2s;">Fechar Analisador</button>
            </div>
        `;

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        document.getElementById('btn-fechar-relatorio').onclick = () => overlay.remove();
        document.getElementById('btn-ok-relatorio').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if(e.target === overlay) overlay.remove(); };
    }

    
    async function realizarAnalisePON() {
        const btnMagico = document.getElementById('btn-analista-pon');
        const inputBusca = document.getElementById('input-busca-cto');
        const textoOriginalBotao = btnMagico.innerHTML;
        const ctoAlvo = inputBusca.value.trim().toLowerCase();

        try {
            
            const botoesModal = Array.from(document.querySelectorAll('button'));
            const btnFecharPop = botoesModal.find(b => b.textContent.includes('Visualizar mesmo assim') || b.textContent.includes('Licença não habilitada'));
            if (btnFecharPop) btnFecharPop.click();

            btnMagico.innerHTML = '⚙️ Lendo...';
            btnMagico.style.background = '#ff8c00';

           
            btnMagico.innerHTML = '📜 Rolando lista...';
            for (let i = 0; i < 5; i++) {
                const tabelas = document.querySelectorAll('.modal-dialog table, .modal-content table, .table-responsive table');
                if (tabelas.length > 0) {
                    const ultimaTabela = tabelas[tabelas.length - 1];
                    const linhas = ultimaTabela.querySelectorAll('tbody tr');
                    if (linhas.length > 0) {
                        linhas[linhas.length - 1].scrollIntoView({ behavior: 'smooth', block: 'end' });
                    }
                }
                const modalBody = document.querySelector('.modal-body');
                if (modalBody) modalBody.scrollTop = modalBody.scrollHeight;

                await delay(800);
            }

            btnMagico.innerHTML = '🧮 Calculando...';

            
            let contagem = {
                total: 0,
                ok: 0,
                atenuadas: 0,
                loss: 0,
                maxSinal: -999, 
                minSinal: 999   
            };

            
            const tabelasFinais = document.querySelectorAll('.modal-dialog table, .modal-content table, .table-responsive table');
            let tabelaAlvo = null;
            let indexRx = -1;
            let indexDesc = -1;

            for (let t of tabelasFinais) {
                const ths = Array.from(t.querySelectorAll('th')).map(th => th.textContent.trim().toLowerCase());
                let tempIndexRx = ths.findIndex(h => h.includes('onu rx') || h.includes('rx onu'));

                if (tempIndexRx !== -1) {
                    tabelaAlvo = t;
                    indexRx = tempIndexRx;
                    indexDesc = ths.findIndex(h => h.includes('descrição') || h.includes('olt'));
                    break;
                }
            }

            if (!tabelaAlvo || indexRx === -1) {
                alert("Coluna de Sinal (ONU RX) não encontrada!");
                return;
            }

            const linhas = tabelaAlvo.querySelectorAll('tbody tr');

            linhas.forEach(tr => {
                const celulas = tr.querySelectorAll('td');
                if (celulas.length > indexRx) {

                    
                    if (ctoAlvo !== "") {
                        let textoDescricao = "";
                        if (indexDesc !== -1 && celulas.length > indexDesc) {
                            textoDescricao = celulas[indexDesc].textContent.trim().toLowerCase();
                        } else {
                            textoDescricao = tr.textContent.trim().toLowerCase();
                        }
                        if (!textoDescricao.includes(ctoAlvo)) return;
                    }

                    contagem.total++;
                    const textoCelulaRx = celulas[indexRx].textContent.trim().toLowerCase();

                    if (textoCelulaRx.includes('los') || textoCelulaRx.includes('down') || textoCelulaRx === '' || textoCelulaRx.includes('--')) {
                        contagem.loss++;
                    } else {
                        const match = textoCelulaRx.match(/(-?\d+(\.\d+)?)/);
                        if (match) {
                            const sinal = parseFloat(match[0]);

                            
                            if (sinal > contagem.maxSinal) contagem.maxSinal = sinal; 
                            if (sinal < contagem.minSinal) contagem.minSinal = sinal; 

                            if (sinal <= LIMITE_ATENUADO) {
                                contagem.atenuadas++;
                            } else {
                                contagem.ok++;
                            }
                        } else {
                             if(textoCelulaRx.includes('up')) contagem.ok++;
                             else contagem.loss++;
                        }
                    }
                }
            });

            mostrarRelatorio(contagem, ctoAlvo);

        } catch (error) {
            console.error("Erro na análise:", error);
            alert("Ocorreu um erro ao analisar a tabela.");
        } finally {
            btnMagico.innerHTML = textoOriginalBotao;
            btnMagico.style.background = '#0056b3';
        }
    }


    
    function injetarInterfaceBusca() {
        if (document.getElementById('container-analista-gpon')) return;

        const modalHeader = document.querySelector('.modal-header');

        if (modalHeader) {
            const containerGeral = document.createElement('div');
            containerGeral.id = 'container-analista-gpon';
            containerGeral.style.cssText = 'display: inline-flex; align-items: center; gap: 10px; margin-left: auto;';

            
            const inputBusca = document.createElement('input');
            inputBusca.id = 'input-busca-cto';
            inputBusca.type = 'text';
            inputBusca.placeholder = 'Filtro CTO (Ex: 561)';
            inputBusca.style.cssText = 'padding: 6px 12px; font-size: 14px; border: 1px solid #ccc; border-radius: 4px; outline: none; width: 140px; box-shadow: inset 0 1px 3px rgba(0,0,0,0.1);';

            
            const btn = document.createElement('button');
            btn.id = 'btn-analista-pon';
            btn.innerHTML = '🔍 Analisar PON';
            btn.style.cssText = 'background: #0056b3; color: white; border: none; padding: 6px 15px; font-size: 14px; border-radius: 4px; cursor: pointer; font-weight: bold; box-shadow: 0 2px 4px rgba(0,0,0,0.2); transition: all 0.2s;';

            btn.onmouseover = () => btn.style.transform = 'translateY(-2px)';
            btn.onmouseout = () => btn.style.transform = 'translateY(0)';

            btn.onclick = realizarAnalisePON;

            
            inputBusca.addEventListener('keypress', function (e) {
                if (e.key === 'Enter') { e.preventDefault(); realizarAnalisePON(); }
            });

            containerGeral.appendChild(inputBusca);
            containerGeral.appendChild(btn);

            
            modalHeader.appendChild(containerGeral);
        }
    }

    
    setInterval(() => {
        const modal = document.querySelector('.modal-dialog');
        if (modal && (modal.innerText.includes("Sumário do Ponlink") || modal.innerText.includes("Status das ONUs"))) {
            injetarInterfaceBusca();
        }
    }, 1500);

})();
