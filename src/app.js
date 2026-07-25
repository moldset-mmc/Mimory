'use strict';

import {
  currentTimeZone,
  formatLocalFileDate,
  isSameLocalDay,
  padTwo,
  parseLocalDateTime,
  toLocalDateInput,
  toLocalTimeInput,
} from './time.js';
import { generateTaskId, completeTask, snoozeTaskById } from './task-actions.js';
import { createNotificationOptions, getDueTasks, markTaskNotified } from './reminders.js';
import {
  loadTasksFromDatabase,
  migrateLegacyTasks,
  replaceTasksInDatabase,
} from './storage.js';
import { parseVoiceText as parseVoiceTextCore } from './voice-parser.js';

const APP_VERSION = '2.1.0';

// ════════════════════════════════════════
// I18N
// ════════════════════════════════════════
const TRANSLATIONS = {
  ru: {
    nav0:'Задачи', nav1:'Выполнено', nav2:'Настройки', nav3:'О нас',
    pg_all:'Все задачи', pg_done:'Выполненные', pg_set:'Настройки', pg_about:'О приложении',
    add_task:'НОВАЯ ЗАДАЧА', edit_task:'РЕДАКТИРОВАНИЕ ЗАДАЧИ',
    task_done:'ЗАДАЧА ВЫПОЛНЕНА', rep_reg:'Повторять регулярно',
    every:'каждые', or:'или',
    u_m:'мин.', u_h:'ч.', u_d:'дн.', u_w:'нед.', u_mo:'мес.', u_y:'лет',
    p_wd:'Будни', p_wk:'Нед.', p_mo:'Мес.', p_yr:'Год',
    speak:'Произносить голосом', melody:'МЕЛОДИЯ',
    ok:'ОК', cancel:'ОТМЕНА', del_task:'УДАЛИТЬ ЗАДАЧУ',
    later:'ПОЗЖЕ', transfer:'ПЕРЕНОС',
    s_ov:'ПРОСРОЧЕННЫЕ', s_td:'СЕГОДНЯ', s_wk:'НЕДЕЛЯ', s_nd:'БЕЗ СРОКА', s_dn:'ВЫПОЛНЕННЫЕ',
    e_act:'Нет активных задач', e_dn:'Нет выполненных задач',
    no_dt:'без срока', no_rep:'не повторять',
    fi_in:'Сработает через:',
    v_go:'Говорите...', v_no:'Голосовой ввод не поддерживается',
    exp_ok:'Данные сохранены!', imp_ok:'Данные восстановлены!',
    s_notif:'НАПОМИНАНИЯ', s_popup:'Показывать всплывающее окно',
    s_voice:'Произносить голосом', s_vibro:'Вибрировать',
    s_silent:'Звонить в бесшумном режиме', s_annoy:'Назойливые напоминания',
    s_mel:'Мелодия', s_vol:'Громкость',
    s_sched:'РАСПОРЯДОК ДНЯ', s_mor:'Утро', s_lun:'Обед', s_eve:'Вечер', s_nit:'Ночь',
    s_back:'РЕЗЕРВНЫЕ КОПИИ', s_save:'Сохранить', s_rest:'Восстановить',
    a_share:'Поделиться', a_notif:'🔔 Уведомления', a_rate:'★ Оценить',
    a_desc:'Умный планировщик задач\nс голосовым управлением',
    edit:'Изменить',
    at:'в',
    min_short:'мин.', h_short:'ч.', d_short:'д.',
    unit_m:'мин', unit_h:'ч', unit_d:'дн', unit_w:'нед', unit_mo:'мес', unit_y:'лет',
    rep_wd:'Будни', rep_wk:'Нед.', rep_mo:'Мес.', rep_yr:'Год',
    search_ph:'Поиск...', task_ph:'Название задачи...',
    melody_soon:'Выбор мелодии — в следующей версии 🎵',
    link_copied:'Ссылка скопирована!',
    notif_granted:'✅ Уведомления включены', notif_denied:'❌ Отклонено',
    file_error:'Ошибка файла',
    sel_select:'Выбрать', sel_done:'Готово',
    sel_none:'Нет выбранных', sel_one:'1 задача выбрана',
    sel_few:'задачи выбрано', sel_many:'задач выбрано',
    deleted_toast:'Удалено задач:',
    cancel_select:'Отмена',
    cat_work:'💼 Работа', cat_personal:'🏠 Личное', cat_health:'💪 Здоровье',
    cat_finance:'💰 Финансы', cat_study:'📚 Учёба',
    stat_total:'Всего', stat_today:'Сегодня', stat_done:'Готово',
    fab_new:'Новая задача', cat_label:'Категория',
    today_lbl:'сегодня',
    tab_all:'Все', tab_today:'Сегодня', tab_overdue:'Просроч.', tab_done:'Готово',
  },
  ro: {
    nav0:'Sarcini', nav1:'Efectuate', nav2:'Setări', nav3:'Despre',
    pg_all:'Toate sarcinile', pg_done:'Efectuate', pg_set:'Setări', pg_about:'Despre',
    add_task:'SARCINĂ NOUĂ', edit_task:'EDITARE SARCINĂ',
    task_done:'SARCINĂ EFECTUATĂ', rep_reg:'Repetare regulată',
    every:'la fiecare', or:'sau',
    u_m:'min.', u_h:'ore', u_d:'zile', u_w:'săpt.', u_mo:'luni', u_y:'ani',
    p_wd:'Lucr.', p_wk:'Săpt.', p_mo:'Lună', p_yr:'An',
    speak:'Pronunță vocal', melody:'MELODIE',
    ok:'OK', cancel:'ANULARE', del_task:'ȘTERGE SARCINA',
    later:'MAI TÂRZIU', transfer:'AMÂNĂ',
    s_ov:'EXPIRATE', s_td:'AZI', s_wk:'SĂPTĂMÂNA', s_nd:'FĂRĂ TERMEN', s_dn:'EFECTUATE',
    e_act:'Nicio sarcină activă', e_dn:'Nicio sarcină efectuată',
    no_dt:'fără termen', no_rep:'nu se repetă',
    fi_in:'Se activează în:',
    v_go:'Vorbiți...', v_no:'Voce nesuportată',
    exp_ok:'Date salvate!', imp_ok:'Date restaurate!',
    s_notif:'MEMENTO-URI', s_popup:'Afișează pop-up',
    s_voice:'Pronunță vocal', s_vibro:'Vibrație',
    s_silent:'Sună în modul silențios', s_annoy:'Memento-uri insistente',
    s_mel:'Melodie', s_vol:'Volum',
    s_sched:'PROGRAM ZILNIC', s_mor:'Dimineață', s_lun:'Prânz', s_eve:'Seară', s_nit:'Noapte',
    s_back:'COPII DE REZERVĂ', s_save:'Salvează', s_rest:'Restaurează',
    a_share:'Distribuie', a_notif:'🔔 Notificări', a_rate:'★ Evaluează',
    a_desc:'Planificator inteligent\ncu comandă vocală',
    edit:'Editare',
    at:'la',
    min_short:'min.', h_short:'ore', d_short:'z.',
    unit_m:'min', unit_h:'ore', unit_d:'zile', unit_w:'săpt', unit_mo:'luni', unit_y:'ani',
    rep_wd:'Lucr.', rep_wk:'Săpt.', rep_mo:'Lună', rep_yr:'An',
    search_ph:'Căutare...', task_ph:'Denumirea sarcinii...',
    melody_soon:'Alegerea melodiei — în versiunea următoare 🎵',
    link_copied:'Link copiat!',
    notif_granted:'✅ Notificări activate', notif_denied:'❌ Respins',
    file_error:'Eroare de fișier',
    sel_select:'Selectare', sel_done:'Gata',
    sel_none:'Nimic selectat', sel_one:'1 sarcină selectată',
    sel_few:'sarcini selectate', sel_many:'sarcini selectate',
    deleted_toast:'Sarcini șterse:',
    cancel_select:'Anulare',
    cat_work:'💼 Muncă', cat_personal:'🏠 Personal', cat_health:'💪 Sănătate',
    cat_finance:'💰 Finanțe', cat_study:'📚 Studiu',
    stat_total:'Total', stat_today:'Azi', stat_done:'Gata',
    fab_new:'Sarcină nouă', cat_label:'Categorie',
    today_lbl:'azi',
    tab_all:'Toate', tab_today:'Azi', tab_overdue:'Expirate', tab_done:'Efectuate',
  }
};

let currentLang = localStorage.getItem('mimory_lang') || 'ru';

function i18n(key) {
  return TRANSLATIONS[currentLang]?.[key] ?? TRANSLATIONS.ru[key] ?? key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = i18n(el.dataset.i18n);
  });
  // Update placeholders
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.placeholder = i18n(el.dataset.i18nPh);
  });
  // Update select mode button if visible
  const selBtn = document.getElementById('selectModeBtn');
  if (selBtn) selBtn.textContent = selectMode ? i18n('sel_done') : i18n('sel_select');
  // Update bulk bar
  updateBulkBar();
  document.getElementById('langBtn').textContent = currentLang === 'ru' ? 'RO' : 'RU';
  buildColorFilters();
  updateFireInfo();
}

function toggleLang() {
  currentLang = currentLang === 'ru' ? 'ro' : 'ru';
  localStorage.setItem('mimory_lang', currentLang);
  applyTranslations();
  render();
  if (currentPage === 2) renderSettings();
  if (currentPage === 3) renderAbout();
}

// ════════════════════════════════════════
// TASK COLORS
// ════════════════════════════════════════
const TASK_COLORS = [
  { id: 'c0', hex: '#ccc'     },
  { id: 'c1', hex: '#e53935'  },
  { id: 'c2', hex: '#d81b60'  },
  { id: 'c3', hex: '#43a047'  },
  { id: 'c4', hex: '#f4511e'  },
  { id: 'c5', hex: '#3949ab'  },
  { id: 'c6', hex: '#f9a825'  },
  { id: 'c7', hex: '#546e7a'  },
];

function getColorHex(colorId) {
  return TASK_COLORS.find(c => c.id === colorId)?.hex ?? '#ccc';
}

// ════════════════════════════════════════
// STATE
// ════════════════════════════════════════
let tasks = [];
let config = {
  popup: true, voice: true, vibro: true, silent: false, annoy: false,
  mor: '07:30', lun: '13:00', eve: '19:00', nit: '00:30',
  melody: 'default', volume: 80,
};

// UI state
let currentPage       = 0;
let categoryFilter    = 'all'; // for redesign tab filtering
let editingTaskId     = null;
let activeColorFilter = '';
let notifTaskId       = null;
let modalDoneState    = false;
let annoyTimer        = null;
let alarmRepeatTimer  = null;

async function loadData() {
  try { Object.assign(config, JSON.parse(localStorage.getItem('mimory_config') || '{}')); } catch {}
  tasks = await migrateLegacyTasks();
}

let tasksWriteQueue = Promise.resolve();

function saveTasks() {
  const snapshot = globalThis.structuredClone
    ? structuredClone(tasks)
    : JSON.parse(JSON.stringify(tasks));

  tasksWriteQueue = tasksWriteQueue
    .catch(() => {})
    .then(async () => {
      await replaceTasksInDatabase(snapshot);
      navigator.serviceWorker?.controller?.postMessage({ type: 'tasks-updated' });
    });
  tasksWriteQueue.catch(error => console.error('Unable to save Mimory tasks:', error));
  return tasksWriteQueue;
}

function saveConfig() { localStorage.setItem('mimory_config', JSON.stringify(config)); }

function generateId() {
  return generateTaskId();
}

// ════════════════════════════════════════
// TIME HELPERS
// ════════════════════════════════════════
const now         = () => new Date();
const startOfDay  = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const endOfWeek   = () => { const d = startOfDay(); d.setDate(d.getDate() + (7 - d.getDay())); return d; };

const MONTHS_RU = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const MONTHS_RO = ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','noi','dec'];

function formatDateTime(isoString) {
  if (!isoString) return i18n('no_dt');
  const date   = new Date(isoString);
  const months = currentLang === 'ru' ? MONTHS_RU : MONTHS_RO;
  return `${date.getDate()} ${months[date.getMonth()]} ${i18n('at')} ${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`;
}

function formatCountdown(isoString) {
  if (!isoString) return '';
  const diff = new Date(isoString) - now();
  if (diff <= 0) return '';
  const totalMinutes = Math.round(diff / 60000);
  if (totalMinutes < 60) return `${i18n('fi_in')} ${totalMinutes} ${i18n('min_short')}`;
  const hours = Math.floor(totalMinutes / 60);
  if (hours < 24) return `${i18n('fi_in')} ${hours}${i18n('h_short')} ${totalMinutes % 60}${i18n('min_short')}`;
  return `${i18n('fi_in')} ${Math.floor(hours / 24)}${i18n('d_short')}`;
}

function formatRepeat(task) {
  if (!task.rep || task.rep === 'none') return i18n('no_rep');
  const presets = { wd: i18n('rep_wd'), wk: i18n('rep_wk'), mo: i18n('rep_mo'), yr: i18n('rep_yr') };
  if (presets[task.rep]) return `↻ ${presets[task.rep]}`;
  const unitLabels = { m:i18n('unit_m'), h:i18n('unit_h'), d:i18n('unit_d'), w:i18n('unit_w'), mo:i18n('unit_mo'), y:i18n('unit_y') };
  return `↻ ${i18n('every')} ${task.rn || 1} ${unitLabels[task.ru || 'd'] || i18n('unit_d')}`;
}

function isOverdue(task) {
  return !task.done && task.dt && new Date(task.dt) < new Date(now() - 120000);
}
function isToday(task) {
  return Boolean(task.dt) && isSameLocalDay(new Date(task.dt), now());
}
function isThisWeek(task) {
  if (!task.dt) return false;
  const d = new Date(task.dt);
  return d >= startOfDay() && d < endOfWeek() && !isToday(task);
}

function parseVoiceText(rawText) {
  return parseVoiceTextCore(rawText, {
    lang: currentLang,
    schedule: config,
    now: new Date(),
  });
}

// ════════════════════════════════════════
// RENDER
// ════════════════════════════════════════
function render() {
  if (currentPage === 0) renderActiveTasks();
  else if (currentPage === 1) renderDoneTasks();
  updateStats();
}

// Redesign tab filter
function setTabFilter(filter, btn) {
  categoryFilter = filter;
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  render();
}

function applyFilters(taskList) {
  let result = taskList;
  if (activeColorFilter) {
    result = result.filter(task => task.col === activeColorFilter);
  }
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  if (query) {
    result = result.filter(task => task.name.toLowerCase().includes(query));
  }
  return result;
}

function renderActiveTasks() {
  let baseTasks = applyFilters(tasks.filter(task => !task.done));

  // Category tab filtering
  const catFilters = { work:'work', personal:'personal', health:'health', finance:'finance', study:'study' };
  if (catFilters[categoryFilter]) {
    baseTasks = baseTasks.filter(t => t.cat === catFilters[categoryFilter]);
  } else if (categoryFilter === 'today') {
    baseTasks = baseTasks.filter(t => !isOverdue(t) && isToday(t));
  } else if (categoryFilter === 'overdue') {
    baseTasks = baseTasks.filter(isOverdue);
  } else if (categoryFilter === 'done') {
    // Redirect to done view
    const doneTasks = applyFilters(tasks.filter(t => t.done));
    document.getElementById('page0').innerHTML = doneTasks.length
      ? doneTasks.map(renderTaskCard).join('')
      : `<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-text">${i18n('e_dn')}</div></div>`;
    updateStats();
    return;
  }

  if (!baseTasks.length) {
    document.getElementById('page0').innerHTML = `<div class="empty-state">
      <div class="empty-icon">✨</div>
      <div class="empty-text">${i18n('e_act')}</div>
    </div>`;
    updateStats();
    return;
  }

  // Sort: overdue first, then by date
  baseTasks.sort((a, b) => {
    if (isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1;
    if (!a.dt && !b.dt) return 0;
    if (!a.dt) return 1;
    if (!b.dt) return -1;
    return new Date(a.dt) - new Date(b.dt);
  });

  document.getElementById('page0').innerHTML = baseTasks.map(renderTaskCard).join('');
  updateStats();
}

function renderDoneTasks() {
  const doneTasks = applyFilters(tasks.filter(task => task.done));
  document.getElementById('page1').innerHTML = doneTasks.length
    ? renderSection('s_dn', doneTasks)
    : `<div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-text">${i18n('e_dn')}</div>
      </div>`;
}

function renderSection(labelKey, taskList) {
  return `
    <div class="section-header">
      <span class="section-label">${i18n(labelKey)}</span>
      <span class="section-count">${taskList.length}</span>
    </div>
    ${taskList.map(renderTaskCard).join('')}
  `;
}

function renderTaskCard(task) {
  const isOv  = isOverdue(task);
  const isSel = selectedIds.has(task.id);

  // Category labels + classes
  const catLabels = { work:i18n('cat_work'), personal:i18n('cat_personal'), health:i18n('cat_health'), finance:i18n('cat_finance'), study:i18n('cat_study') };
  const catClass  = { work:'tag-work', personal:'tag-personal', health:'tag-health', finance:'tag-finance', study:'tag-study' };
  const catTag    = task.cat ? `<span class="task-tag ${catClass[task.cat]||''}">${catLabels[task.cat]||task.cat}</span>` : '';

  // Repeat badge
  const repBadge = (task.rep && task.rep !== 'none') ? '<span class="repeat-badge">🔄</span>' : '';

  // Time display
  const today = toLocalDateInput();
  let timeStr = '';
  if (task.dt) {
    const d = new Date(task.dt);
    const taskDate = toLocalDateInput(d);
    let dateStr;
    if (taskDate === today) {
      dateStr = i18n('today_lbl');
    } else {
      const d = new Date(task.dt);
      const months = currentLang === 'ru'
        ? ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек']
        : ['ian','feb','mar','apr','mai','iun','iul','aug','sep','oct','noi','dec'];
      dateStr = d.getDate() + ' ' + months[d.getMonth()];
    }
    const timeOnly = padTwo(d.getHours()) + ':' + padTwo(d.getMinutes());
    timeStr = `<span class="task-time ${isOv?'overdue':''}">
      <svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
      ${dateStr} ${timeOnly}
    </span>`;
  }

  if (selectMode) {
    return `
      <div class="task-card ${task.done?'done':''} ${isOv?'overdue':''} selectable ${isSel?'selected':''}"
           data-id="${task.id}" onclick="toggleSelectTask('${task.id}', event)">
        <div class="task-check" style="background:${isSel?'#3b82f6':'transparent'};border-color:${isSel?'#3b82f6':'var(--border)'};color:#fff">
          ${isSel?'✓':''}
        </div>
        <div class="task-body">
          <div class="task-title">${escapeHtml(task.name)}</div>
          <div class="task-meta">${timeStr}${catTag}${repBadge}</div>
        </div>
      </div>`;
  }

  return `
    <div class="task-card ${task.done?'done':''} ${isOv?'overdue':''}"
         data-id="${task.id}" data-priority="${task.priority||''}"
         onclick="openModal('${task.id}')">
      <div class="task-check ${task.done?'checked':''}" onclick="event.stopPropagation(); toggleTaskDone('${task.id}')">
        ${task.done ? '✓' : ''}
      </div>
      <div class="task-body">
        <div class="task-title">${escapeHtml(task.name)}</div>
        <div class="task-meta">${timeStr}${catTag}${repBadge}</div>
      </div>
    </div>`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ════════════════════════════════════════
// COLOR FILTERS
// ════════════════════════════════════════
function buildColorFilters() {
  const allDot = `<div class="color-dot ${!activeColorFilter ? 'selected' : ''}"
    style="background:#fff;opacity:${!activeColorFilter ? 1 : .45}"
    onclick="setColorFilter(null)"></div>`;

  const colorDots = TASK_COLORS.slice(1).map(color =>
    `<div class="color-dot ${activeColorFilter === color.id ? 'selected' : ''}"
          style="background:${color.hex}"
          onclick="setColorFilter('${color.id}')"></div>`
  ).join('');

  const cf = document.getElementById('colorFilters'); if (cf) cf.innerHTML = allDot + colorDots;
}

function setColorFilter(colorId) {
  activeColorFilter = colorId || '';
  buildColorFilters();
  render();
}

// ════════════════════════════════════════
// NAVIGATION
// ════════════════════════════════════════
const PAGE_TITLE_KEYS = ['pg_all', 'pg_done', 'pg_set', 'pg_about'];

function goPage(pageIndex) {
  currentPage = pageIndex;
  [0, 1, 2, 3].forEach(i => {
    document.getElementById('page'  + i)?.classList.toggle('active', i === pageIndex);
    document.getElementById('navBtn' + i)?.classList.toggle('active', i === pageIndex);
  });
  const pt = document.getElementById('pageTitle'); if (pt) pt.textContent = i18n(PAGE_TITLE_KEYS[pageIndex]);
  if (pageIndex === 2) renderSettings();
  else if (pageIndex === 3) renderAbout();
  else render();
}

// ════════════════════════════════════════
// MODAL
// ════════════════════════════════════════
function openModal(taskId) {
  editingTaskId = taskId || null;
  const task = taskId ? tasks.find(t => t.id === taskId) : null;

  document.getElementById('modalTitle').textContent = i18n(task ? 'edit_task' : 'add_task');
  document.getElementById('fieldName').value = task ? task.name : '';

  if (task?.dt) {
    const date = new Date(task.dt);
    document.getElementById('fieldDate').value = toLocalDateInput(date);
    document.getElementById('fieldTime').value = toLocalTimeInput(date);
  } else {
    const defaultDate = new Date();
    defaultDate.setHours(defaultDate.getHours() + 1, 0, 0, 0);
    document.getElementById('fieldDate').value = toLocalDateInput(defaultDate);
    document.getElementById('fieldTime').value = toLocalTimeInput(defaultDate);
  }

  buildColorPicker(task?.col || 'c0');

  const hasRepeat = task?.rep && task.rep !== 'none';
  setToggle('repeatToggle', hasRepeat);
  document.getElementById('repeatDetails').classList.toggle('visible', !!hasRepeat);

  if (task) {
    document.getElementById('fieldRepeatNum').value  = task.rn || 1;
    document.getElementById('fieldRepeatUnit').value = task.ru || 'd';
  }

  setToggle('voiceToggle', task ? task.voice : config.voice);

  // Restore category chips
  document.querySelectorAll('.cat-chip').forEach(b => {
    b.classList.toggle('sel', b.dataset.cat === (task?.cat || ''));
  });

  modalDoneState = task?.done || false;
  document.getElementById('modalDoneBox').classList.toggle('checked', modalDoneState);
  document.getElementById('modalDeleteBtn').style.display = task ? 'block' : 'none';

  updateFireInfo();
  document.getElementById('overlay').classList.add('active');
  // Auto-focus removed — prevents keyboard popping up on task open
}

function closeModal() {
  document.getElementById('overlay').classList.remove('active');
}

function handleOverlayClick(event) {
  if (event.target === document.getElementById('overlay')) closeModal();
}

function toggleModalDone() {
  modalDoneState = !modalDoneState;
  document.getElementById('modalDoneBox').classList.toggle('checked', modalDoneState);
}

function buildColorPicker(selectedColorId) {
  document.getElementById('colorPicker').innerHTML = TASK_COLORS.map(color =>
    `<div class="color-option ${selectedColorId === color.id ? 'selected' : ''}"
          style="background:${color.hex}"
          data-color-id="${color.id}"
          onclick="selectColor('${color.id}')"></div>`
  ).join('');
}

function selectColor(colorId) {
  document.querySelectorAll('.color-option').forEach(el => el.classList.remove('selected'));
  document.querySelector(`.color-option[data-color-id="${colorId}"]`)?.classList.add('selected');
}

// No more fragile style.background string comparison!
function getSelectedColorId() {
  return document.querySelector('.color-option.selected')?.dataset.colorId || 'c0';
}

function toggleRepeat() {
  const toggle  = document.getElementById('repeatToggle');
  const details = document.getElementById('repeatDetails');
  toggle.classList.toggle('on');
  details.classList.toggle('visible', toggle.classList.contains('on'));
}

function setToggle(id, value) {
  document.getElementById(id)?.classList.toggle('on', !!value);
}

function getToggle(id) {
  return document.getElementById(id)?.classList.contains('on') ?? false;
}

function applyRepeatPreset() {
  const preset = document.getElementById('fieldRepeatPreset').value;
  const presetMap = { wd:{u:'d',n:1}, wk:{u:'w',n:1}, mo:{u:'mo',n:1}, yr:{u:'y',n:1} };
  if (presetMap[preset]) {
    document.getElementById('fieldRepeatUnit').value = presetMap[preset].u;
    document.getElementById('fieldRepeatNum').value  = presetMap[preset].n;
  }
}

function shiftTime(amount, unit) {
  const date = getModalDateTime() || new Date();
  if (unit === 'm') date.setMinutes(date.getMinutes() + amount);
  else if (unit === 'h') date.setHours(date.getHours() + amount);
  else if (unit === 'd') date.setDate(date.getDate() + amount);
  document.getElementById('fieldDate').value = toLocalDateInput(date);
  document.getElementById('fieldTime').value = toLocalTimeInput(date);
  updateFireInfo();
}

function getModalDateTime() {
  const dateStr = document.getElementById('fieldDate').value;
  const timeStr = document.getElementById('fieldTime').value;
  return parseLocalDateTime(dateStr, timeStr || '00:00');
}

function updateFireInfo() {
  const date = getModalDateTime();
  document.getElementById('fireInfo').textContent = date ? formatCountdown(date.toISOString()) : '';
}

function pickMelody() {
  alert(i18n('melody_soon'));
}

// ════════════════════════════════════════
// TASK CRUD
// ════════════════════════════════════════
function saveTask() {
  const name = document.getElementById('fieldName').value.trim();
  if (!name) { document.getElementById('fieldName').focus(); return; }

  const dateStr = document.getElementById('fieldDate').value;
  const timeStr = document.getElementById('fieldTime').value;
  const scheduledDate = dateStr ? parseLocalDateTime(dateStr, timeStr || '00:00') : null;
  if (dateStr && !scheduledDate) return;
  const dt = scheduledDate?.toISOString() || null;

  const colorId   = getSelectedColorId();
  const hasRepeat = getToggle('repeatToggle');
  const preset    = document.getElementById('fieldRepeatPreset').value;
  const rep       = hasRepeat ? (preset || 'custom') : 'none';
  const rn        = parseInt(document.getElementById('fieldRepeatNum').value) || 1;
  const ru        = document.getElementById('fieldRepeatUnit').value;
  const voice     = getToggle('voiceToggle');
  // Category from chips
  const selChip   = document.querySelector('.cat-chip.sel');
  const cat       = selChip ? selChip.dataset.cat : '';

  if (editingTaskId) {
    const index = tasks.findIndex(t => t.id === editingTaskId);
    if (index >= 0) {
      Object.assign(tasks[index], {
        name, dt, col: colorId, rep, rn, ru, voice, cat,
        done: modalDoneState,
        timeZone: currentTimeZone(),
        lastNotifiedFor: tasks[index].dt === dt ? tasks[index].lastNotifiedFor : null,
      });
    }
  } else {
    tasks.push({
      id: generateId(), name, dt,
      col: colorId, rep, rn, ru, voice, cat,
      done: false,
      timeZone: currentTimeZone(),
      lastNotifiedFor: null,
      createdAt: new Date().toISOString(),
    });
  }

  saveTasks();
  closeModal();
  render();
}

function deleteTask() {
  if (!editingTaskId) return;
  tasks = tasks.filter(t => t.id !== editingTaskId);
  saveTasks();
  closeModal();
  render();
}

function toggleTaskDone(taskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;

  if (task.done) {
    task.done = false;
    task.completedAt = null;
  } else {
    completeTask(tasks, taskId);
  }

  saveTasks();
  render();
}

// ════════════════════════════════════════
// WEB AUDIO ALARM
// ════════════════════════════════════════
let audioContext = null;
let alarmOscillators = [];

function getAudioContext() {
  if (!audioContext || audioContext.state === 'closed') {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playAlarm() {
  try {
    const ctx = getAudioContext();
    stopAlarm();
    const volume  = config.volume / 100;
    const melody  = [
      { freq: 880,  start: 0,    duration: .12 },
      { freq: 880,  start: .15,  duration: .12 },
      { freq: 880,  start: .30,  duration: .12 },
      { freq: 1047, start: .50,  duration: .15 },
      { freq: 880,  start: .68,  duration: .12 },
      { freq: 1047, start: .85,  duration: .15 },
      { freq: 1175, start: 1.05, duration: .25 },
    ];

    melody.forEach(({ freq, start, duration }) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      const startTime = ctx.currentTime + start;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
      alarmOscillators.push(osc);
    });

    if (config.annoy) {
      alarmRepeatTimer = setTimeout(() => playAlarm(), 2500);
    }
  } catch (err) {
    console.warn('Audio error:', err);
  }
}

function stopAlarm() {
  clearTimeout(alarmRepeatTimer);
  alarmRepeatTimer = null;
  alarmOscillators.forEach(osc => { try { osc.stop(); } catch {} });
  alarmOscillators = [];
}

// Unlock AudioContext on first user interaction
document.addEventListener('touchstart', () => { try { getAudioContext(); } catch {} }, { once: true, passive: true });
document.addEventListener('click',      () => { try { getAudioContext(); } catch {} }, { once: true });


// ════════════════════════════════════════
// TEXT-TO-SPEECH
// ════════════════════════════════════════
function speakTask(task) {
  // Глобальный переключатель в Настройках
  if (!config.voice) return;
  // Переключатель конкретной задачи
  if (!task.voice) return;
  if (!('speechSynthesis' in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(task.name);
  utterance.lang   = currentLang === 'ru' ? 'ru-RU' : 'ro-RO';
  utterance.rate   = 0.95;
  utterance.pitch  = 1.0;
  utterance.volume = Math.min((config.volume || 80) / 100, 1);

  setTimeout(() => window.speechSynthesis.speak(utterance), 800);
}

// ════════════════════════════════════════
// NOTIFICATIONS
// ════════════════════════════════════════
let reminderCheckInFlight = false;

async function showSystemNotification(task) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return false;

  await registration.showNotification(
    `Mimory — ${task.name}`,
    createNotificationOptions(task, {
      lang: currentLang,
      body: `⏰ ${formatDateTime(task.dt)}`,
      requireInteraction: config.annoy,
    }),
  );
  return true;
}

async function checkReminders() {
  if (reminderCheckInFlight) return;
  reminderCheckInFlight = true;

  try {
    const dueTasks = getDueTasks(tasks, now());
    if (!dueTasks.length) return;

    for (const task of dueTasks) {
      if (config.popup && !document.hidden && !notifTaskId) {
        notifTaskId = task.id;
        showNotifPopup(task);
      }
      await showSystemNotification(task).catch(error => console.warn('Notification error:', error));
      markTaskNotified(task);
    }

    await saveTasks();
  } finally {
    reminderCheckInFlight = false;
  }
}

function showNotifPopup(task) {
  document.getElementById('notifTitle').textContent = task.name;
  document.getElementById('notifTime').textContent  = task.dt
    ? `${padTwo(new Date(task.dt).getHours())}:${padTwo(new Date(task.dt).getMinutes())}`
    : '';

  const popup = document.getElementById('notifPopup');
  popup.classList.add('active');

  playAlarm();
  speakTask(task);
  if (config.vibro && navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);

  if (config.annoy) {
    clearInterval(annoyTimer);
    let repeatCount = 0;
    annoyTimer = setInterval(() => {
      if (++repeatCount > 10 || !popup.classList.contains('active')) {
        clearInterval(annoyTimer);
        stopAlarm();
        return;
      }
      popup.classList.add('shake');
      setTimeout(() => popup.classList.remove('shake'), 400);
      if (config.vibro && navigator.vibrate) navigator.vibrate([300, 100, 300]);
      playAlarm();
      speakTask(task);
    }, 60000);
  } else {
    setTimeout(() => {
      popup.classList.remove('active');
      notifTaskId = null;
      stopAlarm();
    }, 15000);
  }
}

function completeNotif() {
  if (notifTaskId) toggleTaskDone(notifTaskId);
  hideNotifPopup();
}

function snoozeTask() {
  if (!notifTaskId) { hideNotifPopup(); return; }
  const result = snoozeTaskById(tasks, notifTaskId, 10);
  if (result.changed) {
    saveTasks();
    render();
  }
  hideNotifPopup();
}

function transferTask() {
  if (!notifTaskId) { hideNotifPopup(); return; }
  const task = tasks.find(t => t.id === notifTaskId);
  if (task) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const original = task.dt ? new Date(task.dt) : tomorrow;
    tomorrow.setHours(original.getHours(), original.getMinutes(), 0, 0);
    task.dt = tomorrow.toISOString();
    task.timeZone = currentTimeZone();
    task.lastNotifiedFor = null;
    saveTasks();
    render();
  }
  hideNotifPopup();
}

function hideNotifPopup() {
  clearInterval(annoyTimer);
  stopAlarm();
  window.speechSynthesis?.cancel();
  document.getElementById('notifPopup').classList.remove('active');
  notifTaskId = null;
}

// ════════════════════════════════════════
// TOAST
// ════════════════════════════════════════
let toastTimer     = null;
let toastTaskId    = null;

function showToast(message, taskId) {
  toastTaskId = taskId;
  const toast        = document.getElementById('toast');
  const toastText    = document.getElementById('toastText');
  const toastEditBtn = document.getElementById('toastEditBtn');

  toastText.textContent    = message;
  toastEditBtn.textContent = i18n('edit');
  toast.style.opacity      = '1';
  toast.classList.add('visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.classList.remove('visible'), 300);
  }, 5000);
}

function editLastTask() {
  clearTimeout(toastTimer);
  const toast = document.getElementById('toast');
  toast.style.opacity = '0';
  toast.classList.remove('visible');
  if (toastTaskId) openModal(toastTaskId);
}

// ════════════════════════════════════════
// VOICE INPUT
// ════════════════════════════════════════
let speechRecognizer = null;

function startVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) { alert(i18n('v_no')); return; }

  if (speechRecognizer) { speechRecognizer.stop(); return; }

  speechRecognizer = new SpeechRecognition();
  speechRecognizer.lang = currentLang === 'ru' ? 'ru-RU' : 'ro-RO';
  speechRecognizer.continuous = false;
  speechRecognizer.interimResults = false;

  speechRecognizer.onstart = () => {
    document.getElementById('fabMic').classList.add('recording');
    document.getElementById('voiceIndicator').classList.add('active');
    document.getElementById('voiceText').textContent = i18n('v_go');
  };

  speechRecognizer.onresult = event => {
    const rawText = event.results[0][0].transcript;
    const parsed  = parseVoiceText(rawText);
    if (!parsed.name) return;

    const newId = generateId();
    tasks.push({
      id: newId,
      name: parsed.name,
      dt: parsed.date ? parsed.date.toISOString() : null,
      col: 'c0', rep: 'none', rn: 1, ru: 'd', cat: '',
      voice: config.voice,
      done: false,
      timeZone: currentTimeZone(),
      lastNotifiedFor: null,
      createdAt: new Date().toISOString(),
    });
    saveTasks();
    render();

    const timeStr = parsed.date
      ? ` · ${padTwo(parsed.date.getHours())}:${padTwo(parsed.date.getMinutes())}`
      : '';
    showToast(`✅ ${parsed.name}${timeStr}`, newId);
  };

  speechRecognizer.onerror = () => { stopVoiceUI(); speechRecognizer = null; };
  speechRecognizer.onend   = () => { stopVoiceUI(); speechRecognizer = null; };
  speechRecognizer.start();
}

function stopVoiceUI() {
  document.getElementById('fabMic').classList.remove('recording');
  document.getElementById('voiceIndicator').classList.remove('active');
}

// ════════════════════════════════════════
// SEARCH & SHARE
// ════════════════════════════════════════
function toggleSearch() {
  const bar = document.getElementById('searchBar');
  bar.classList.toggle('open');
  if (bar.classList.contains('open')) {
    document.getElementById('searchInput').focus();
  } else {
    document.getElementById('searchInput').value = '';
    render();
  }
}

function shareApp() {
  const shareData = {
    title: 'Mimory',
    text: i18n('a_desc').replace('\n', ' '),
    url: location.href,
  };
  if (navigator.share) {
    navigator.share(shareData);
  } else {
    navigator.clipboard?.writeText(location.href);
    alert(i18n('link_copied'));
  }
}

// ════════════════════════════════════════
// SETTINGS PAGE
// ════════════════════════════════════════
function renderSettings() {
  const toggleHtml = key =>
    `<div class="toggle ${config[key] ? 'on' : ''}" onclick="toggleConfigKey('${key}')"></div>`;

  document.getElementById('page2').innerHTML = `<div class="settings-page">
    <div class="settings-section-title">${i18n('s_notif')}</div>
    <div class="settings-card">
      <div class="settings-item"><span class="settings-item-name">${i18n('s_popup')}</span>${toggleHtml('popup')}</div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_voice')}</span>${toggleHtml('voice')}</div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_vibro')}</span>${toggleHtml('vibro')}</div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_silent')}</span>${toggleHtml('silent')}</div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_annoy')}</span>${toggleHtml('annoy')}</div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_mel')}</span><span class="settings-item-value">›</span></div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_vol')}</span><span class="settings-item-value">${config.volume}%</span></div>
    </div>
    <div class="settings-section-title">${i18n('s_sched')}</div>
    <div class="settings-card">
      <div class="settings-item"><span class="settings-item-name">${i18n('s_mor')}</span><input class="settings-time-input" type="time" value="${config.mor}" onchange="updateSchedule('mor',this.value)"></div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_lun')}</span><input class="settings-time-input" type="time" value="${config.lun}" onchange="updateSchedule('lun',this.value)"></div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_eve')}</span><input class="settings-time-input" type="time" value="${config.eve}" onchange="updateSchedule('eve',this.value)"></div>
      <div class="settings-item"><span class="settings-item-name">${i18n('s_nit')}</span><input class="settings-time-input" type="time" value="${config.nit}" onchange="updateSchedule('nit',this.value)"></div>
    </div>
    <div class="settings-section-title">${i18n('s_back')}</div>
    <div class="settings-card">
      <div class="settings-item" onclick="exportData()"><span class="settings-item-name">${i18n('s_save')}</span><span class="settings-item-value">›</span></div>
      <div class="settings-item" onclick="importData()"><span class="settings-item-name">${i18n('s_rest')}</span><span class="settings-item-value">›</span></div>
    </div>
  </div>`;
}

function toggleConfigKey(key) {
  config[key] = !config[key];
  saveConfig();
  renderSettings();
}

function updateSchedule(key, value) {
  if (!['mor', 'lun', 'eve', 'nit'].includes(key) || !/^\d{2}:\d{2}$/.test(value)) return;
  config[key] = value;
  saveConfig();
}

// ════════════════════════════════════════
// ABOUT PAGE
// ════════════════════════════════════════
function renderAbout() {
  document.getElementById('page3').innerHTML = `<div class="about-page">
    <div class="about-logo">
      <span class="about-logo-mic">🎤</span>
      <span class="about-logo-ok">Ok..</span>
    </div>
    <div>
      <div class="about-name">Mimory</div>
      <div class="about-version">${i18n('pg_about')} · v${APP_VERSION}</div>
    </div>
    <div class="about-desc">${i18n('a_desc').replace('\n', '<br>')}</div>
    <div class="about-btns">
      <button class="about-btn about-btn-outline" onclick="shareApp()">${i18n('a_share')}</button>
      <button class="about-btn about-btn-filled"  onclick="requestNotifPermission()">${i18n('a_notif')}</button>
    </div>
    <div class="about-links">
      <div class="about-link" onclick="exportData()">📤 ${i18n('s_save')} (JSON)</div>
      <div class="about-link" onclick="importData()">📥 ${i18n('s_rest')} (JSON)</div>
      <div class="about-link" onclick="goPage(2)">⚙️ ${i18n('pg_set')}</div>
    </div>
    <div style="font-size:11px;color:var(--color-text-dim);margin-top:8px">moldset-mmc.github.io/Mimory</div>
  </div>`;
}

function requestNotifPermission() {
  if (!('Notification' in window)) return;
  Notification.requestPermission().then(permission => {
    const granted = permission === 'granted';
    alert(granted ? i18n('notif_granted') : i18n('notif_denied'));
  });
}

// ════════════════════════════════════════
// EXPORT / IMPORT
// ════════════════════════════════════════
function exportData() {
  const blob = new Blob(
    [JSON.stringify({ v: APP_VERSION, exportedAt: new Date().toISOString(), tasks, cfg: config }, null, 2)],
    { type: 'application/json' }
  );
  const link = document.createElement('a');
  link.href     = URL.createObjectURL(blob);
  link.download = `mimory_${formatLocalFileDate()}.json`;
  link.click();
}

function importData() {
  const input    = document.createElement('input');
  input.type     = 'file';
  input.accept   = '.json';
  input.onchange = event => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.tasks) {
          tasks = data.tasks;
          if (data.cfg) Object.assign(config, data.cfg);
          await saveTasks();
          saveConfig();
          render();
          alert(i18n('imp_ok'));
        }
      } catch {
        alert(i18n('file_error'));
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

// ════════════════════════════════════════
// SERVICE WORKER & PWA
// ════════════════════════════════════════
async function registerBackgroundReminderChecks(registration) {
  if ('sync' in registration) {
    registration.sync.register('check-reminders').catch(() => {});
  }

  if ('periodicSync' in registration) {
    try {
      const permission = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (permission.state === 'granted') {
        await registration.periodicSync.register('check-reminders', {
          minInterval: 15 * 60 * 1000,
        });
      }
    } catch {
      // Periodic Background Sync is optional and browser-controlled.
    }
  }
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;

  const registration = await navigator.serviceWorker.register('./sw.js', { type: 'module' });
  await registerBackgroundReminderChecks(registration);

  navigator.serviceWorker.addEventListener('message', async event => {
    if (event.data?.type !== 'tasks-updated') return;
    tasks = await loadTasksFromDatabase();
    render();
    if (event.data.taskId && !event.data.silent) openModal(event.data.taskId);
  });
}

// ════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ════════════════════════════════════════
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeModal();
  if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
    event.preventDefault();
    openModal();
  }
});

document.getElementById('fieldName').addEventListener('keydown', event => {
  if (event.key === 'Enter') saveTask();
});

document.getElementById('fieldDate').addEventListener('change', updateFireInfo);
document.getElementById('fieldTime').addEventListener('change', updateFireInfo);


// ════════════════════════════════════════
// BULK SELECT
// ════════════════════════════════════════
let selectMode = false;
let selectedIds = new Set();

function toggleSelectMode() {
  selectMode = !selectMode;
  selectedIds.clear();
  const btn = document.getElementById('selectModeBtn');
  const bar = document.getElementById('bulkBar');
  const nav = document.querySelector('.bottom-nav');
  const fab = document.querySelector('.fab-area');
  btn.classList.toggle('active', selectMode);
  btn.textContent = selectMode ? i18n('sel_done') : i18n('sel_select');
  bar.classList.toggle('visible', selectMode);
  if (nav) nav.style.display = selectMode ? 'none' : 'flex';
  if (fab) fab.style.display = selectMode ? 'none' : 'flex';
  updateBulkBar();
  render();
}

function toggleSelectTask(taskId, event) {
  event.stopPropagation();
  if (selectedIds.has(taskId)) selectedIds.delete(taskId);
  else selectedIds.add(taskId);
  updateBulkBar();
  // Update just this card's visual
  const card = document.querySelector(`.task-card[data-id="${taskId}"]`);
  if (card) {
    card.classList.toggle('selected', selectedIds.has(taskId));
    const box = card.querySelector('.task-select-box');
    if (box) box.textContent = selectedIds.has(taskId) ? '✓' : '';
  }
}

function updateBulkBar() {
  const n = selectedIds.size;
  const infoEl    = document.getElementById('bulkInfo');
  const deleteBtn = document.getElementById('bulkDeleteBtn');
  const cancelBtn = document.getElementById('bulkCancelBtn');
  if (!infoEl) return; // bulk bar not in DOM yet

  infoEl.textContent =
    n === 0 ? i18n('sel_none') :
    n === 1 ? i18n('sel_one')  :
    n < 5   ? `${n} ${i18n('sel_few')}` : `${n} ${i18n('sel_many')}`;

  if (deleteBtn) deleteBtn.style.opacity = n > 0 ? '1' : '.45';
  if (cancelBtn) cancelBtn.textContent = i18n('cancel_select');
}

function bulkDelete() {
  if (selectedIds.size === 0) return;
  const n = selectedIds.size;
  tasks = tasks.filter(t => !selectedIds.has(t.id));
  saveTasks();
  toggleSelectMode();
  showToast(`🗑 ${i18n('deleted_toast')} ${n}`, null);
}

// selectCatChip helper
function selectCatChip(btn) {
  const same = btn.classList.contains('sel');
  document.querySelectorAll('.cat-chip').forEach(b => b.classList.remove('sel'));
  if (!same) btn.classList.add('sel');
}

Object.assign(window, {
  applyRepeatPreset,
  bulkDelete,
  closeModal,
  completeNotif,
  deleteTask,
  editLastTask,
  exportData,
  goPage,
  handleOverlayClick,
  importData,
  openModal,
  pickMelody,
  requestNotifPermission,
  saveTask,
  selectCatChip,
  selectColor,
  setColorFilter,
  setTabFilter,
  shareApp,
  shiftTime,
  snoozeTask,
  startVoice,
  toggleConfigKey,
  toggleLang,
  toggleModalDone,
  toggleRepeat,
  toggleSearch,
  toggleSelectMode,
  toggleSelectTask,
  toggleTaskDone,
  transferTask,
  updateSchedule,
});

async function init() {
  try {
    await loadData();
  } catch (error) {
    console.error('Unable to load Mimory data:', error);
    tasks = [];
  }

  buildColorFilters();
  applyTranslations();
  render();

  registerServiceWorker().catch(error => console.warn('Service worker registration failed:', error));

  const params = new URLSearchParams(location.search);
  if (params.get('new') === '1') setTimeout(() => openModal(), 500);
  if (params.get('taskId')) setTimeout(() => openModal(params.get('taskId')), 500);

  setInterval(checkReminders, 30_000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkReminders();
  });
  checkReminders();
}

init();
