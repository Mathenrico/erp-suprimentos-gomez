// Configuração da Conexão
const SUPABASE_URL = 'https://qaenuruwgspyjgdplcgq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_i6tWgeTRdWUTyYBI_cGwFg_mpQwZdOv';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let moduloAtual = 'todos';

// --- CONTROLE DE AUTENTICAÇÃO COM SUPABASE ---
supabaseClient.auth.onAuthStateChange((event, session) => {
    const telaLogin = document.getElementById('telaLogin');
    const appSistema = document.getElementById('appSistema');

    if (session) {
        if (telaLogin) telaLogin.classList.add('hidden');
        if (appSistema) {
            appSistema.classList.remove('hidden');
            appSistema.classList.add('flex');
        }
        carregarRequisicoes();
        renderizarClientesSelect();
        renderizarCategoriasSelect();
    } else {
        if (telaLogin) telaLogin.classList.remove('hidden');
        if (appSistema) {
            appSistema.classList.add('hidden');
            appSistema.classList.remove('flex');
        }
    }
});

async function fazerLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const senha = document.getElementById('loginSenha').value;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: senha
    });

    if (error) {
        alert('Erro ao entrar: ' + error.message);
    }
}

async function fazerLogout() {
    await supabaseClient.auth.signOut();
}

// --- MÓDULO DE CLIENTES ---
async function cadastrarCliente() {
    const nome = document.getElementById('cliNome').value;
    const tipo = document.getElementById('cliFat').value;
    if (!nome) return alert('Digite o nome do cliente.');

    const { error } = await supabaseClient.from('clientes').insert([{ nome, tipo_faturamento: tipo }]);
    if (error) return alert('Erro ao cadastrar cliente.');
   
    alert('Cliente cadastrado com sucesso!');
    document.getElementById('cliNome').value = '';
    renderizarClientesSelect();
}

async function renderizarClientesSelect() {
    const { data } = await supabaseClient.from('clientes').select('*');
    const select = document.getElementById('clienteRequisicao');
    if (!select || !data) return;
   
    select.innerHTML = '<option value="">Selecione o Cliente / Solicitante</option>';
    data.forEach(c => select.innerHTML += `<option value="${c.id}">${c.nome} (${c.tipo_faturamento})</option>`);
}

// --- MÓDULO DE CATEGORIAS E PRODUTOS ---
async function cadastrarCategoria() {
    const nome = document.getElementById('catNome').value;
    if (!nome) return alert('Digite o nome da categoria.');

    const { error } = await supabaseClient.from('categorias').insert([{ nome }]);
    if (error) return alert('Erro ao cadastrar categoria.');
   
    alert('Categoria cadastrada com sucesso!');
    document.getElementById('catNome').value = '';
    renderizarCategoriasSelect();
}

async function renderizarCategoriasSelect() {
    const { data } = await supabaseClient.from('categorias').select('*');
    const select = document.getElementById('prodCategoriaSelect');
    if (!select || !data) return;
   
    select.innerHTML = '<option value="">Selecione a Categoria</option>';
    data.forEach(cat => select.innerHTML += `<option value="${cat.id}">${cat.nome}</option>`);
}

async function cadastrarProduto() {
    const categoria_id = document.getElementById('prodCategoriaSelect').value;
    const nome = document.getElementById('prodNome').value;

    if (!categoria_id) return alert('Selecione uma categoria.');
    if (!nome) return alert('Digite o nome do produto.');

    const { error } = await supabaseClient.from('produtos').insert([{ categoria_id, nome }]);
    if (error) return alert('Erro ao cadastrar produto.');

    alert('Produto cadastrado com sucesso!');
    document.getElementById('prodNome').value = '';
}

// --- MÓDULO DE REQUISIÇÕES E FILTROS ---
async function carregarRequisicoes() {
    let query = supabaseClient
        .from('requisicoes')
        .select('*, clientes(nome, tipo_faturamento)')
        .order('created_at', { ascending: false });

    if (moduloAtual === 'cotacoes') query = query.eq('tipo', 'Cotação');
    if (moduloAtual === 'locacoes') query = query.eq('tipo', 'Locação');
    if (moduloAtual === 'compras') query = query.eq('tipo', 'Compra');

    const { data, error } = await query;

    if (error) {
        console.error('Erro ao carregar:', error);
        return;
    }

    const container = document.getElementById('conteudoDinamico');
    if (!container) return;
   
    if (!data || data.length === 0) {
        container.innerHTML = `<p class="text-slate-400 text-center py-8">Nenhum registro encontrado para este módulo.</p>`;
        return;
    }

    let html = `
        <div class="overflow-x-auto">
            <table class="w-full text-sm border-collapse border border-slate-800">
                <thead>
                    <tr class="bg-slate-950 text-slate-400">
                        <th class="p-3 text-left border border-slate-800">ID</th>
                        <th class="p-3 text-left border border-slate-800">Tipo</th>
                        <th class="p-3 text-left border border-slate-800">Cliente / Solicitante</th>
                        <th class="p-3 text-center border border-slate-800">Status</th>
                        <th class="p-3 text-center border border-slate-800">Data</th>
                        <th class="p-3 text-center border border-slate-800">Ações</th>
                    </tr>
                </thead>
                <tbody>
    `;

    data.forEach(req => {
        const dataFormatada = new Date(req.created_at).toLocaleDateString('pt-BR');
        const nomeCliente = req.clientes ? req.clientes.nome : 'Não vinculado';
        const statusBadge = req.status === 'FINALIZADO'
            ? '<span class="px-2 py-0.5 rounded text-xs bg-emerald-950 text-emerald-400 border border-emerald-800">FINALIZADO</span>'
            : '<span class="px-2 py-0.5 rounded text-xs bg-amber-950 text-amber-400 border border-amber-800">PENDENTE</span>';

        html += `
            <tr class="hover:bg-slate-800/40 transition border-b border-slate-800">
                <td class="p-3 text-emerald-400 font-mono">#${req.id.slice(0, 8)}</td>
                <td class="p-3 text-white">${req.tipo}</td>
                <td class="p-3 text-slate-300">${nomeCliente}</td>
                <td class="p-3 text-center">${statusBadge}</td>
                <td class="p-3 text-center text-slate-400">${dataFormatada}</td>
                <td class="p-3 text-center flex justify-center gap-2">
                    <button onclick="verDetalhes('${req.id}', '${nomeCliente}', '${req.tipo}', '${req.status}')" class="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-xs font-semibold transition">
                        Ver / Painel
                    </button>
                    <button onclick="excluirRequisicao('${req.id}')" class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-xs font-semibold transition">
                        Excluir
                    </button>
                </td>
            </tr>
        `;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

function mudarModulo(modulo) {
    moduloAtual = modulo;
   
    ['todos', 'cotacoes', 'locacoes', 'compras'].forEach(m => {
        const btn = document.getElementById(`btn-${m}`);
        if (btn) {
            if (m === modulo) {
                btn.className = "w-full text-left px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-bold transition-all duration-200 border border-emerald-400 shadow-[0_0_15px_rgba(5,150,105,0.6)] transform translate-x-1";
            } else {
                btn.className = "w-full text-left px-4 py-2.5 rounded-lg bg-slate-900 text-slate-300 text-sm font-medium transition-all duration-200 border border-slate-800 hover:bg-slate-800 hover:text-white shadow-sm";
            }
        }
    });

    const titulo = document.getElementById('tituloModulo');
    if (titulo) {
        if (modulo === 'todos') titulo.innerText = 'Painel Geral de Requisições';
        else titulo.innerText = `Módulo de ${modulo.charAt(0).toUpperCase() + modulo.slice(1)}`;
    }
    carregarRequisicoes();
}

function abrirModal() {
    document.getElementById('modalRequisicao').classList.remove('hidden');
    renderizarClientesSelect();
}
function fecharModal() { document.getElementById('modalRequisicao').classList.add('hidden'); }

async function criarRequisicao(event) {
    event.preventDefault();
    const tipo = document.getElementById('tipoOperacao').value;
    const cliente_id = document.getElementById('clienteRequisicao').value;

    if (!cliente_id) return alert('Selecione um cliente!');

    const { error } = await supabaseClient.from('requisicoes').insert([{ tipo, cliente_id, status: 'PENDENTE' }]);

    if (error) return alert('Erro ao salvar requisição!');

    fecharModal();
    document.getElementById('formNovaReq').reset();
    carregarRequisicoes();
}

// --- FUNÇÃO DE EXCLUSÃO DA REQUISIÇÃO ---
async function excluirRequisicao(id) {
    if (!confirm("Tem certeza que deseja excluir esta requisição? Esta ação removerá todos os itens e cotações vinculados.")) return;

    const { error } = await supabaseClient
        .from('requisicoes')
        .delete()
        .eq('id', id);
    
    if (error) {
        alert("Erro ao excluir: " + error.message);
    } else {
        alert("Requisição excluída com sucesso!");
        carregarRequisicoes();
    }
}

// --- PAINEL DE DETALHES ---
async function verDetalhes(id, clienteNome, tipo, status) {
    const container = document.getElementById('conteudoDinamico');

    const { data: itens } = await supabaseClient.from('itens_requisicao').select('*').eq('requisicao_id', id);
    const { data: cotacoes } = await supabaseClient.from('cotacoes_fornecedores').select('*').eq('requisicao_id', id);

    let itensHtml = (!itens || itens.length === 0)
        ? `<tr><td colspan="3" class="p-4 text-center text-slate-500 italic">Nenhum material adicionado.</td></tr>`
        : itens.map(item => `
            <tr class="hover:bg-slate-800/40 transition border-b border-slate-800">
                <td class="p-3 text-white">${item.descricao}</td>
                <td class="p-3 text-center text-slate-300">${item.peso_kg} kg</td>
                <td class="p-3 text-center"><button onclick="removerItem('${item.id}', '${id}', '${clienteNome}', '${tipo}', '${status}')" class="text-red-400 hover:text-red-300 text-xs">Remover</button></td>
            </tr>`).join('');

    let cotacoesHtml = (!cotacoes || cotacoes.length === 0)
        ? `<tr><td colspan="3" class="p-4 text-center text-slate-500 italic">Nenhuma cotação cadastrada.</td></tr>`
        : cotacoes.map(cot => `
            <tr class="hover:bg-slate-800/40 transition border-b border-slate-800">
                <td class="p-3 text-white font-medium">${cot.nome_fornecedor}</td>
                <td class="p-3 text-center text-emerald-400 font-bold">R$ ${parseFloat(cot.valor_total).toFixed(2)}</td>
                <td class="p-3 text-center"><span class="px-2 py-0.5 rounded text-xs bg-slate-800 text-slate-300 border border-slate-700">${cot.status_concorrencia}</span></td>
            </tr>`).join('');

    const isFinalizado = status === 'FINALIZADO';

    container.innerHTML = `
        <div id="painelExportavel" class="space-y-6 bg-slate-900 p-2 rounded-lg">
            <div class="bg-slate-900 p-6 rounded-lg border border-slate-800 flex justify-between items-center shadow-lg">
                <div>
                    <button onclick="carregarRequisicoes()" class="text-xs text-emerald-400 hover:underline mb-2 inline-block">← Voltar para lista</button>
                    <h4 class="text-xl font-bold text-white">Cliente: ${clienteNome}</h4>
                    <p class="text-xs text-slate-400 mt-1">Tipo: ${tipo} | Status: <span class="${isFinalizado ? 'text-emerald-400' : 'text-amber-400'} font-bold">${status}</span></p>
                </div>
                <div class="flex gap-2 items-center">
                    <button onclick="exportarPDF()" class="bg-red-900/60 hover:bg-red-900 text-red-200 border border-red-700 px-3 py-1.5 rounded text-xs font-semibold transition">📄 PDF</button>
                    <button onclick="exportarJPG()" class="bg-amber-900/60 hover:bg-amber-900 text-amber-200 border border-amber-700 px-3 py-1.5 rounded text-xs font-semibold transition">🖼️ JPG</button>
                    <button onclick="exportarXLS('${clienteNome}', '${tipo}')" class="bg-emerald-900/60 hover:bg-emerald-900 text-emerald-200 border border-emerald-700 px-3 py-1.5 rounded text-xs font-semibold transition">📊 XLS</button>
                    ${!isFinalizado ? `<button onclick="finalizarRequisicao('${id}')" class="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded text-xs font-bold transition shadow-lg shadow-emerald-900/20">✓ FINALIZAR</button>` : `<span class="text-xs text-emerald-400 font-bold bg-emerald-950 px-3 py-1.5 rounded border border-emerald-800">ENCERRADO</span>`}
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="bg-slate-900 p-6 rounded-lg border border-slate-800 shadow-lg">
                    <div class="flex justify-between items-center mb-4">
                        <h5 class="font-bold text-slate-300">Lista de Materiais</h5>
                        ${!isFinalizado ? `<button onclick="abrirModalAdicionarMaterial('${id}', '${clienteNome}', '${tipo}', '${status}')" class="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 text-xs rounded font-semibold">+ Material</button>` : ''}
                    </div>
                    <table class="w-full text-sm border-collapse border border-slate-800">
                        <thead><tr class="bg-slate-950 text-slate-400"><th class="p-2.5 text-left border border-slate-800">Descrição</th><th class="p-2.5 text-center border border-slate-800">Peso</th><th class="p-2.5 text-center border border-slate-800">Ação</th></tr></thead>
                        <tbody>${itensHtml}</tbody>
                    </table>
                </div>

                <div class="bg-slate-900 p-6 rounded-lg border border-slate-800 shadow-lg">
                    <div class="flex justify-between items-center mb-4">
                        <h5 class="font-bold text-slate-300">Quadro de Concorrência</h5>
                        ${!isFinalizado ? `<button onclick="adicionarCotacao('${id}', '${clienteNome}', '${tipo}', '${status}')" class="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 text-xs rounded font-semibold">+ Fornecedor</button>` : ''}
                    </div>
                    <table class="w-full text-sm border-collapse border border-slate-800">
                        <thead><tr class="bg-slate-950 text-slate-400"><th class="p-2.5 text-left border border-slate-800">Fornecedor</th><th class="p-2.5 text-center border border-slate-800">Valor Total</th><th class="p-2.5 text-center border border-slate-800">Status</th></tr></thead>
                        <tbody>${cotacoesHtml}</tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// --- FLUXO DE ADICIONAR MATERIAL VIA PRODUTO CADASTRADO ---
async function abrirModalAdicionarMaterial(requisicaoId, clienteNome, tipo, status) {
    const { data: categorias } = await supabaseClient.from('categorias').select('*');
    if (!categorias || categorias.length === 0) return alert('Cadastre uma categoria e produtos primeiro na barra lateral.');

    let catsHtml = categorias.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');

    const divModal = document.createElement('div');
    divModal.id = 'modalMaterialDinamico';
    divModal.className = 'fixed inset-0 bg-black/70 backdrop-blur-sm flex justify-center items-center z-50';
    divModal.innerHTML = `
        <div class="bg-slate-900 p-6 rounded-xl border border-slate-800 w-full max-w-sm shadow-2xl space-y-4">
            <h3 class="text-md font-bold text-white">Selecionar Material Cadastrado</h3>
            <div>
                <label class="block text-xs text-slate-400 mb-1">Categoria</label>
                <select id="selCatMat" onchange="carregarProdutosPorCategoria(this.value)" class="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white text-sm">
                    <option value="">Selecione a Categoria</option>
                    ${catsHtml}
                </select>
            </div>
            <div>
                <label class="block text-xs text-slate-400 mb-1">Produto</label>
                <select id="selProdMat" class="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white text-sm">
                    <option value="">Primeiro selecione a categoria</option>
                </select>
            </div>
            <div>
                <label class="block text-xs text-slate-400 mb-1">Peso Estimado (kg)</label>
                <input id="inputPesoMat" type="number" step="0.01" placeholder="Ex: 45.5" class="w-full bg-slate-800 border border-slate-700 p-2 rounded text-white text-sm">
            </div>
            <div class="flex justify-end gap-2 mt-4">
                <button onclick="document.getElementById('modalMaterialDinamico').remove()" class="px-3 py-1.5 bg-slate-800 rounded text-xs text-slate-300">Cancelar</button>
                <button onclick="salvarMaterialRequisicao('${requisicaoId}', '${clienteNome}', '${tipo}', '${status}')" class="px-3 py-1.5 bg-emerald-600 rounded text-xs text-white font-bold">Adicionar</button>
            </div>
        </div>
    `;
    document.body.appendChild(divModal);
}

async function carregarProdutosPorCategoria(categoriaId) {
    const selectProd = document.getElementById('selProdMat');
    if (!categoriaId) {
        selectProd.innerHTML = '<option value="">Primeiro selecione a categoria</option>';
        return;
    }
    const { data: produtos } = await supabaseClient.from('produtos').select('*').eq('categoria_id', categoriaId);
    if (!produtos || produtos.length === 0) {
        selectProd.innerHTML = '<option value="">Nenhum produto cadastrado nesta categoria</option>';
        return;
    }
    selectProd.innerHTML = '<option value="">Selecione o Produto</option>';
    produtos.forEach(p => selectProd.innerHTML += `<option value="${p.nome}">${p.nome}</option>`);
}

async function salvarMaterialRequisicao(requisicaoId, clienteNome, tipo, status) {
    const selectProd = document.getElementById('selProdMat');
    const descricao = selectProd.value;
    const peso_kg = parseFloat(document.getElementById('inputPesoMat').value);

    if (!descricao) return alert('Selecione um produto.');
    if (isNaN(peso_kg)) return alert('Informe um peso válido.');

    const { error } = await supabaseClient.from('itens_requisicao').insert([{ requisicao_id: requisicaoId, descricao, peso_kg }]);
    if (error) return alert('Erro ao salvar material.');

    document.getElementById('modalMaterialDinamico').remove();
    verDetalhes(requisicaoId, clienteNome, tipo, status);
}

// --- AÇÕES DO FLUXO ---
async function finalizarRequisicao(id) {
    if (!confirm("Deseja realmente finalizar esta solicitação?")) return;

    const { error } = await supabaseClient.from('requisicoes').update({ status: 'FINALIZADO' }).eq('id', id);
    if (error) return alert("Erro ao finalizar.");

    alert("Requisição finalizada com sucesso!");
    carregarRequisicoes();
}

async function removerItem(itemId, requisicaoId, clienteNome, tipo, status) {
    await supabaseClient.from('itens_requisicao').delete().eq('id', itemId);
    verDetalhes(requisicaoId, clienteNome, tipo, status);
}

async function adicionarCotacao(requisicaoId, clienteNome, tipo, status) {
    const nome_fornecedor = prompt("Nome do Fornecedor:");
    if (!nome_fornecedor) return;
    const valor_total = parseFloat(prompt("Valor Total da Cotação:"));
    if (isNaN(valor_total)) return alert("Valor inválido.");

    await supabaseClient.from('cotacoes_fornecedores').insert([{ requisicao_id: requisicaoId, nome_fornecedor, valor_total }]);
    verDetalhes(requisicaoId, clienteNome, tipo, status);
}

// --- FUNÇÕES DE EXPORTAÇÃO (PDF, JPG, XLS) ---
function exportarPDF() {
    window.print();
}

function exportarJPG() {
    const elemento = document.getElementById('painelExportavel');
    if (typeof html2canvas === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        script.onload = () => dispararCapturaJPG(elemento);
        document.head.appendChild(script);
    } else {
        dispararCapturaJPG(elemento);
    }
}

function dispararCapturaJPG(elemento) {
    html2canvas(elemento, { backgroundColor: '#020617' }).then(canvas => {
        const link = document.createElement('a');
        link.download = 'requisicao-gomez.jpg';
        link.href = canvas.toDataURL('image/jpeg', 0.9);
        link.click();
    });
}

function exportarXLS(cliente, tipo) {
    const conteudoTabela = document.getElementById('painelExportavel').innerHTML;
    const blob = new Blob([`
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"></head>
        <body>
            <h2>Relatório - ${cliente} (${tipo})</h2>
            ${conteudoTabela}
        </body>
        </html>
    `], { type: 'application/vnd.ms-excel' });
   
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio-${cliente.toLowerCase().replace(/\s+/g, '-')}.xls`;
    link.click();
}