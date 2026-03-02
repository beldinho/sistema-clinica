// ==========================================
// CONFIGURAÇÃO E ESTADO
// ==========================================
const API_URL = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
    ? 'http://127.0.0.1:5000/chat'
    : '/chat';

const HORARIOS = [
    '08:00', '08:30', '09:00', '09:30',
    '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30'
];

const agenda = {};
let enviandoMensagem = false;

// ==========================================
// INICIALIZAÇÃO
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    renderizarAgenda();
    definirDataAtual();
    definirHoraBoasVindas();
    configurarFormulario();
});

// ==========================================
// AGENDA
// ==========================================
function renderizarAgenda() {
    const lista = document.getElementById('scheduleList');
    lista.innerHTML = '';

    HORARIOS.forEach(horario => {
        const slot = document.createElement('div');
        slot.className = 'schedule-slot';
        slot.id = `slot-${horario.replace(':', '')}`;

        const ocupado = agenda[horario];

        slot.innerHTML = `
            <span class="slot-time">${horario}</span>
            <div class="slot-divider"></div>
            <div class="slot-info">
                <span class="slot-status">${ocupado ? 'Ocupado' : 'Disponível'}</span>
                ${ocupado ? `<span class="slot-patient-name">${escapeHTML(ocupado)}</span>` : ''}
            </div>
        `;

        if (ocupado) slot.classList.add('occupied');

        lista.appendChild(slot);
    });
}

function agendarHorario(nome, horario) {
    if (!horario || !nome) return false;

    const partes = horario.split(':');
    if (partes.length !== 2) return false;

    const horaFormatada = partes[0].padStart(2, '0') + ':' + partes[1].padStart(2, '0');

    if (!HORARIOS.includes(horaFormatada)) {
        console.warn(`Horário inválido: ${horario}`);
        return false;
    }

    if (agenda[horaFormatada]) {
        console.warn(`Horário já ocupado: ${horaFormatada}`);
        return false;
    }

    agenda[horaFormatada] = nome;
    renderizarAgenda();

    const slot = document.getElementById(`slot-${horaFormatada.replace(':', '')}`);
    if (slot) {
        slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    return true;
}

// ==========================================
// CHAT
// ==========================================
function configurarFormulario() {
    const form = document.getElementById('chatForm');
    const input = document.getElementById('messageInput');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (enviandoMensagem) return;

        const texto = input.value.trim();
        if (!texto) return;

        enviandoMensagem = true;
        input.value = '';
        input.focus();

        adicionarMensagem(texto, 'patient');
        await enviarMensagem(texto);
        enviandoMensagem = false;
    });
}

function adicionarMensagem(texto, tipo) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${tipo}`;

    const agora = new Date();
    const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    msgDiv.innerHTML = `
        <div class="message-bubble">${escapeHTML(texto)}</div>
        <span class="message-time">${hora}</span>
    `;

    container.appendChild(msgDiv);
    scrollParaFim();
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function scrollParaFim() {
    const container = document.getElementById('chatMessages');
    requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
    });
}

async function enviarMensagem(texto) {
    const sendBtn = document.getElementById('sendButton');
    const input = document.getElementById('messageInput');
    const typing = document.getElementById('typingIndicator');

    sendBtn.disabled = true;
    input.disabled = true;
    typing.style.display = 'flex';

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mensagem: texto })
        });

        if (!response.ok) {
            throw new Error(`Erro HTTP: ${response.status}`);
        }

        const data = await response.json();

        await delay(500 + Math.random() * 700);

        if (data && typeof data.resposta === 'string') {
            adicionarMensagem(data.resposta, 'secretary');
        }

        if (data && data.agendamento && data.agendamento.nome && data.agendamento.horario) {
            const sucesso = agendarHorario(data.agendamento.nome, data.agendamento.horario);
            if (sucesso) {
                await delay(500);
                adicionarMensagemSistema(
                    `✅ Consulta agendada: ${data.agendamento.nome} às ${data.agendamento.horario}`
                );
            } else {
                adicionarMensagemSistema(`⚠️ Horário indisponível ou inválido.`);
            }
        }

    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        adicionarMensagemSistema('⚠️ Não foi possível conectar ao servidor.');
    } finally {
        sendBtn.disabled = false;
        input.disabled = false;
        typing.style.display = 'none';
        input.focus();
    }
}

function adicionarMensagemSistema(texto) {
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'message-date';
    div.textContent = texto;
    container.appendChild(div);
    scrollParaFim();
}

// ==========================================
// UTILITÁRIOS
// ==========================================
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function definirDataAtual() {
    const el = document.getElementById('currentDate');
    const hoje = new Date();
    const opcoes = { weekday: 'long', day: 'numeric', month: 'long' };
    const dataFormatada = hoje.toLocaleDateString('pt-BR', opcoes);
    el.textContent = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
}

function definirHoraBoasVindas() {
    const el = document.getElementById('welcomeTime');
    if (el) {
        const agora = new Date();
        el.textContent = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
}