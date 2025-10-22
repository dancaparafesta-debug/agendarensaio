const scriptURL = "https://script.google.com/macros/s/AKfycbyQ85Fw3mxjaUR0ehMEpSji6b2wru-HD_oN0bqKeur7E7YhJEEPbEWiuwBkmnEbco-B/exec";

const sheetName = "Agendamentos - Dança para Festa";

const calendarioEl = document.getElementById('calendar');
const horariosEl = document.getElementById('horarios');
const erroEl = document.getElementById('erro');
const bookingSection = document.getElementById('bookingSection');
const agendarBtn = document.getElementById('agendarBtn');

const horariosFixos = ['10:00','15:00','17:00','19:00'];

// smooth open
agendarBtn.addEventListener('click', () => {
  bookingSection.classList.remove('hidden');
  bookingSection.scrollIntoView({behavior:'smooth'});
  carregarCalendario();
});

async function carregarCalendario() {
  calendarioEl.innerHTML = '';
  horariosEl.innerHTML = '';
  erroEl.textContent = 'Carregando...';
  try {
    const res = await fetch(scriptURL + '?action=listDates');
    const datas = await res.json();
    erroEl.textContent = '';
    // datas is expected as array [{data:'YYYY-MM-DD', horarios:[], cheio:false},...]
    datas.forEach(d => {
      const dateObj = new Date(d.data + 'T00:00:00');
      const dayBtn = document.createElement('div');
      dayBtn.className = 'day';
      dayBtn.innerHTML = '<div class="date">' + ('0'+dateObj.getDate()).slice(-2) + '/' + ('0'+(dateObj.getMonth()+1)).slice(-2) + '</div><div class="wk">' + dateObj.toLocaleDateString('pt-BR',{weekday:'short'}) + '</div><div class="slots-preview">' + (d.cheio? 'Lotado' : d.horarios.join(' • ')) + '</div>';
      if (!d.cheio) { dayBtn.addEventListener('click', () => mostrarHorarios(d.data)); }
      calendarioEl.appendChild(dayBtn);
    });
  } catch(e) {
    console.error(e);
    erroEl.textContent = 'Erro ao carregar o calendário.';
  }
}

async function mostrarHorarios(dateISO) {
  horariosEl.innerHTML = '<p>Carregando horários...</p>';
  try {
    const res = await fetch(scriptURL + '?action=getAvailability&date=' + encodeURIComponent(dateISO));
    const obj = await res.json();
    horariosEl.innerHTML = '';
    horariosFixos.forEach(h => {
      const btn = document.createElement('button');
      btn.className = 'slot' + (obj.availableSlots && obj.availableSlots.includes(h) ? '' : ' disabled');
      btn.textContent = h;
      if (obj.availableSlots && obj.availableSlots.includes(h)) { btn.addEventListener('click', () => abrirForm(dateISO, h)); }
      horariosEl.appendChild(btn);
    });
  } catch(e) {
    console.error(e);
    erroEl.textContent = 'Erro ao carregar horários.';
  }
}

function abrirForm(dateISO, hora) {
  horariosEl.innerHTML = `
    <div class="card">
      <h3>Confirmar agendamento - ${dateISO} às ${hora}</h3>
      <form id="formAgendamento">
        <label>Nome da mãe</label><br><input name="nomeMae" required><br>
        <label>Nome da anfitriã</label><br><input name="nomeAnfitria" required><br>
        <label>Telefone (com DDD)</label><br><input name="telefone" required><br>
        <label>Tipo de dança</label><br>
        <select name="tipoDanca" required>
          <option value="Valsa com o Pai">Valsa com o Pai</option>
          <option value="Dança com o Príncipe">Dança com o Príncipe</option>
          <option value="Abertura de Pista">Abertura de Pista</option>
        </select><br><br>
        <button type="submit" class="btn primary">Confirmar e abrir WhatsApp</button>
      </form>
      <p id="formMsg" class="erro"></p>
    </div>
  `;
  const form = document.getElementById('formAgendamento');
  const formMsg = document.getElementById('formMsg');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    formMsg.textContent = 'Enviando...';
    const fd = new FormData(form);
    const payload = {
      action: 'book',
      date: dateISO,
      time: hora,
      mae: fd.get('nomeMae'),
      anfitria: fd.get('nomeAnfitria'),
      phone: fd.get('telefone'),
      dance: fd.get('tipoDanca')
    };
    try {
      const res = await fetch(scriptURL, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
      const r = await res.json();
      if (r && r.status === 'ok') {
        formMsg.textContent = 'Agendamento confirmado! Abrindo WhatsApp...';
        const text = encodeURIComponent(`Olá! 😊 Gostaria de confirmar meu agendamento de ensaio.%0A👩 Mãe: ${payload.mae}%0A👑 Anfitriã: ${payload.anfitria}%0A💃 Dança: ${payload.dance}%0A📅 Data: ${dateISO}%0A⏰ Horário: ${hora}`);
        window.open('https://wa.me/5521979346639?text=' + text, '_blank');
        setTimeout(() => carregarCalendario(), 800);
      } else {
        formMsg.textContent = 'Erro: horário possivelmente já reservado.';
      }
    } catch(e) {
      console.error(e);
      formMsg.textContent = 'Erro ao enviar. Tente novamente.';
    }
  });
}

