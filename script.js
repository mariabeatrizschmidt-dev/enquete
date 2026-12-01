
import USER_KEYS from "./user-keys.js";

const STORAGE_KEY = "evorian_research_votes_v1";
const USED_KEY = "evorian_research_used_v1";
const SESSION_KEY = "evorian_research_session_v1";

const $ = (selector) => document.querySelector(selector);

const screens = {
  access: $("#access-screen"),
  build: $("#build-screen"),
  vote: $("#vote-screen"),
  thanks: $("#thanks-screen")
};

let currentTester = null;
let selectedOption = null;

function showScreen(name) {
  Object.values(screens).forEach(screen => screen.classList.remove("active"));
  screens[name].classList.add("active");
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function getVotes() {
  return readStorage(STORAGE_KEY, []);
}

function getUsedKeys() {
  return readStorage(USED_KEY, []);
}

function normalizeKey(value) {
  return value.trim().toUpperCase();
}

function startBuild(name) {
  $("#build-title").textContent = `Olá, ${name}!`;
  $("#build-message").textContent = "Estamos preparando seu espaço de pesquisa.";

  showScreen("build");

  const duration = 2600;
  const startedAt = performance.now();

  function animate(now) {
    const progress = Math.min((now - startedAt) / duration, 1);
    const percent = Math.round(progress * 100);

    $("#progress-bar").style.width = `${percent}%`;
    $("#progress-label").textContent = `INICIALIZANDO · ${percent}%`;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      $("#build-message").textContent = "Tudo pronto. Sua opinião começa agora.";
      setTimeout(() => showScreen("vote"), 550);
    }
  }

  requestAnimationFrame(animate);
}

$("#access-form").addEventListener("submit", (event) => {
  event.preventDefault();

  const key = normalizeKey($("#access-key").value);
  const tester = USER_KEYS[key];
  const error = $("#access-error");

  if (!tester) {
    error.textContent = "Chave inválida. Verifique e tente novamente.";
    return;
  }

  if (getUsedKeys().includes(key)) {
    error.textContent = "Esta chave já foi utilizada.";
    return;
  }

  currentTester = { key, name: tester.testerName };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentTester));

  error.textContent = "";
  startBuild(currentTester.name);
});

$("#options-grid").addEventListener("click", (event) => {
  const option = event.target.closest(".option");
  if (!option) return;

  selectedOption = option.dataset.option;

  document.querySelectorAll(".option").forEach(item => {
    item.classList.toggle("selected", item === option);
  });

  $("#vote-button").disabled = false;
  $("#selection-hint").textContent = `Selecionado: ${selectedOption}`;
});

$("#vote-button").addEventListener("click", () => {
  if (!currentTester || !selectedOption) return;

  const usedKeys = getUsedKeys();

  if (usedKeys.includes(currentTester.key)) {
    alert("Esta chave já registrou um voto neste navegador.");
    return;
  }

  const votes = getVotes();

  const vote = {
    testerName: currentTester.name,
    option: selectedOption,
    date: new Date().toISOString()
  };

  try {
    votes.push(vote);
    usedKeys.push(currentTester.key);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(votes));
    localStorage.setItem(USED_KEY, JSON.stringify(usedKeys));
  } catch {
    alert("Não foi possível registrar seu voto neste navegador.");
    return;
  }

  // Exportação local fica disponível no console durante a pesquisa.
  console.info("EVORIAN Research: voto registrado localmente.");

  showScreen("thanks");
});

window.exportEvorianResults = function () {
  const votes = getVotes();

  if (!votes.length) {
    alert("Ainda não há votos registrados neste navegador.");
    return;
  }

  const rows = [
    ["Participante", "Escolha", "Data"],
    ...votes.map(vote => [
      vote.testerName,
      vote.option,
      vote.date
    ])
  ];

  const csv = rows.map(row =>
    row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(";")
  ).join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `evorian-research-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();

  URL.revokeObjectURL(url);
};

console.info(
  "Para exportar os resultados locais, execute: exportEvorianResults()"
);
