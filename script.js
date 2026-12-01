
const API = {
  verify: "/api/verify-key",
  vote: "/api/vote"
};

const screens = {
  access: document.querySelector("#access-screen"),
  welcome: document.querySelector("#welcome-screen"),
  voting: document.querySelector("#voting-screen"),
  transition: document.querySelector("#transition-screen"),
  thanks: document.querySelector("#thanks-screen")
};

const accessForm = document.querySelector("#access-form");
const accessInput = document.querySelector("#access-key");
const accessError = document.querySelector("#access-error");
const accessButton = document.querySelector("#access-button");
const welcomeTitle = document.querySelector("#welcome-title");
const progressFill = document.querySelector("#build-progress-fill");
const buildCaption = document.querySelector("#build-caption");
const cursorLayer = document.querySelector("#cursor-layer");
const voteButton = document.querySelector("#vote-button");
const selectionHint = document.querySelector("#selection-hint");
const optionCards = [...document.querySelectorAll(".option-card")];

let sessionToken = null;
let selectedOption = null;
let isSubmitting = false;

const optionNames = {
  minimalista: "Minimalista",
  corporativa: "Corporativa",
  editorial: "Editorial / Informativa",
  futurista: "Futurista / Imersiva",
  profissional: "Minimalista profissional"
};

function showScreen(name) {
  Object.values(screens).forEach(screen => screen.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

function setAccessError(message = "") {
  accessError.textContent = message;
}

async function postJSON(url, data) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(data)
  });

  let result = {};
  try {
    result = await response.json();
  } catch {
    throw new Error("O servidor retornou uma resposta inválida.");
  }

  if (!response.ok || result.ok !== true) {
    throw new Error(result.message || "Não foi possível concluir a operação.");
  }

  return result;
}

accessForm.addEventListener("submit", async event => {
  event.preventDefault();

  const key = accessInput.value.trim().toUpperCase();
  if (!key) return;

  setAccessError("");
  accessButton.disabled = true;
  accessButton.querySelector("span").textContent = "Verificando...";

  try {
    const result = await postJSON(API.verify, { key });

    if (!result.testerName || !result.sessionToken) {
      throw new Error("A resposta de identificação está incompleta.");
    }

    sessionToken = result.sessionToken;

    const firstName = result.testerName.trim().split(/\s+/)[0];
    welcomeTitle.textContent = `Olá, ${firstName}!`;

    showScreen("welcome");
    startConstruction();
  } catch (error) {
    setAccessError(error.message);
  } finally {
    accessButton.disabled = false;
    accessButton.querySelector("span").textContent = "Continuar";
  }
});

const cursorColors = ["#568dff", "#c47cff", "#45cdbd", "#ff8d9e"];

function createCursor(name, color, left, top, delay) {
  const cursor = document.createElement("div");
  cursor.className = "fake-cursor";
  cursor.style.left = `${left}%`;
  cursor.style.top = `${top}%`;
  cursor.style.animationDelay = `${delay}s`;
  cursor.style.setProperty("--cursor-color", color);

  cursor.innerHTML = `
    <svg viewBox="0 0 18 22" fill="none" aria-hidden="true">
      <path d="M2 1L15 13L9 14L6 21L2 1Z"
        fill="${color}" stroke="white" stroke-width="1"/>
    </svg>
    <span>${name}</span>
  `;

  cursorLayer.appendChild(cursor);
}

function startConstruction() {
  const names = [
    "EVORIAN Design",
    "Interface Agent",
    "Research Agent",
    "Experience Agent"
  ];

  names.forEach((name, index) => {
    createCursor(
      name,
      cursorColors[index],
      15 + index * 17,
      28 + (index % 2) * 30,
      index * -.7
    );
  });

  const captions = [
    "Organizando referências e componentes...",
    "Preparando as direções visuais...",
    "Estruturando as opções de avaliação...",
    "Sua experiência está quase pronta."
  ];

  let progress = 0;
  let captionIndex = 0;

  const interval = setInterval(() => {
    progress += 4;
    progressFill.style.width = `${Math.min(progress, 100)}%`;

    if (progress >= (captionIndex + 1) * 25 && captionIndex < captions.length - 1) {
      captionIndex++;
      buildCaption.textContent = captions[captionIndex];
    }

    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(() => showScreen("voting"), 500);
    }
  }, 110);
}

optionCards.forEach(card => {
  card.addEventListener("click", () => {
    if (isSubmitting) return;

    optionCards.forEach(item => item.classList.remove("selected"));
    card.classList.add("selected");

    selectedOption = card.dataset.option;
    voteButton.disabled = false;
    selectionHint.textContent = `Selecionado: ${optionNames[selectedOption]}`;
  });
});

voteButton.addEventListener("click", async () => {
  if (!selectedOption || !sessionToken || isSubmitting) return;

  isSubmitting = true;
  voteButton.disabled = true;
  voteButton.textContent = "Registrando voto...";

  try {
    // O servidor deve confirmar o registro antes de iniciar a animação.
    await postJSON(API.vote, {
      sessionToken,
      option: selectedOption
    });

    showScreen("transition");

    // A transição luminosa permanece por aproximadamente 2 segundos.
    setTimeout(() => {
      showScreen("thanks");
    }, 2000);

  } catch (error) {
    isSubmitting = false;
    voteButton.disabled = false;
    voteButton.innerHTML = 'Votar <span aria-hidden="true">↗</span>';
    selectionHint.textContent = error.message;
  }
});
