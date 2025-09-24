const board = document.getElementById("board");
const piecesArea = document.getElementById("pieces-area");
const paintingSelect = document.getElementById("paintingSelect");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");
const preview = document.getElementById("preview");
const progress = document.getElementById("progress");
const progressText = document.getElementById("progress-text");
const progressFill = document.querySelector(".progress-fill");
const message = document.getElementById("message");

const images = [
  {
    name: "Mona Lisa",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/400px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg",
  },
  {
    name: "A Última Ceia",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Leonardo_da_Vinci_-_The_Last_Supper_high_res.jpg/400px-Leonardo_da_Vinci_-_The_Last_Supper_high_res.jpg",
  },
  {
    name: "Salvator Mundi",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Leonardo_da_Vinci%2C_Salvator_Mundi%2C_c.1500%2C_oil_on_walnut%2C_45.4_%C3%97_65.6_cm.jpg/400px-Leonardo_da_Vinci%2C_Salvator_Mundi%2C_c.1500%2C_oil_on_walnut%2C_45.4_%C3%97_65.6_cm.jpg",
  },
  {
    name: "São João Batista",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Leonardo_da_Vinci_-_Saint_John_the_Baptist_C2RMF_retouched.jpg/400px-Leonardo_da_Vinci_-_Saint_John_the_Baptist_C2RMF_retouched.jpg",
  },
  {
    name: "Dama com Arminho",
    src: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/Lady_with_an_Ermine_-_Leonardo_da_Vinci_-_Google_Art_Project.jpg/400px-Lady_with_an_Ermine_-_Leonardo_da_Vinci_-_Google_Art_Project.jpg",
  },
];

let currentImageSrc = images[0].src; // Default Mona Lisa
let pieces = [];
let draggedPiece = null;
let draggedOffset = { x: 0, y: 0 };
let gridSize = 4;
let pieceSize = 100;
let threshold = 75;
let isDragging = false; // Flag para evitar múltiplos drags

// Atualiza tamanhos dinamicamente
function updateSizes() {
  pieceSize = Math.floor(board.offsetWidth / gridSize);
  threshold = pieceSize * 0.75;
  pieces.forEach((piece, i) => {
    if (piece.classList.contains("snapped")) {
      const { x, y } = getCorrectPosition(i);
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      piece.style.width = `${pieceSize}px`;
      piece.style.height = `${pieceSize}px`;
    } else if (draggedPiece === piece && isDragging) {
      // Ajusta peça em drag durante resize
      dragUpdate(pieceSize);
    }
  });
}

// Handler de resize
function resizeHandler() {
  updateSizes();
}
window.addEventListener("resize", resizeHandler);
resizeHandler();

// Atualiza barra de progresso
function updateProgress() {
  const snappedCount = pieces.filter((piece) =>
    piece.classList.contains("snapped")
  ).length;
  progressText.textContent = `${snappedCount}/16 peças encaixadas`;
  progressFill.style.width = `${(snappedCount / 16) * 100}%`;
  progress.style.display = "block";
}

// Posições corretas
function getCorrectPosition(index) {
  const row = Math.floor(index / gridSize);
  const col = index % gridSize;
  return {
    x: col * pieceSize,
    y: row * pieceSize,
    row,
    col,
  };
}

// Mostra preview ao selecionar
paintingSelect.addEventListener("change", () => {
  const selectedIndex = parseInt(paintingSelect.value);
  preview.innerHTML = `<img src="${images[selectedIndex].src}" alt="${images[selectedIndex].name}" loading="lazy">`;
  preview.style.display = "block";
  resetBtn.style.display = "none";
});

// Inicial preview
preview.innerHTML = `<img src="${images[0].src}" alt="${images[0].name}" loading="lazy">`;

// Cria as peças usando Canvas
async function createPieces() {
  const boardSize = board.offsetWidth;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = currentImageSrc;

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Falha ao carregar imagem"));
    });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = boardSize;
    canvas.height = boardSize;
    ctx.drawImage(img, 0, 0, boardSize, boardSize);

    board.innerHTML = "";
    piecesArea.innerHTML =
      '<h3>Banco de Peças</h3><div class="pieces-grid"></div>';
    const piecesGrid = piecesArea.querySelector(".pieces-grid");
    pieces = [];

    const tileSize = boardSize / gridSize;

    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / gridSize);
      const col = i % gridSize;

      const tileCanvas = document.createElement("canvas");
      tileCanvas.width = tileSize;
      tileCanvas.height = tileSize;
      const tileCtx = tileCanvas.getContext("2d");
      tileCtx.drawImage(
        canvas,
        col * tileSize,
        row * tileSize,
        tileSize,
        tileSize,
        0,
        0,
        tileSize,
        tileSize
      );

      tileCanvas.toBlob(
        (blob) => {
          const dataUrl = URL.createObjectURL(blob);
          const piece = document.createElement("div");
          piece.classList.add("piece", "in-bank");
          const { row: correctRow, col: correctCol } = getCorrectPosition(i);

          piece.style.backgroundImage = `url(${dataUrl})`;
          piece.style.backgroundSize = "100% 100%";
          piece.dataset.index = i;
          piece.dataset.correctRow = correctRow;
          piece.dataset.correctCol = correctCol;

          piece.addEventListener("mousedown", startDrag);
          piece.addEventListener("touchstart", startDrag, { passive: false });
          piecesGrid.appendChild(piece);
          pieces.push(piece);
          updateProgress();
        },
        "image/jpeg",
        0.9
      ); // Qualidade maior para visibilidade
    }

    canvas.remove();
    updateSizes();
  } catch (error) {
    message.textContent = error.message;
  }
}

// Atualiza posição durante drag (usando transform para suavidade e performance)
let rafId = null;
function dragUpdate(currentPieceSize, clientX, clientY) {
  if (!draggedPiece) return;

  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    const boardRect = board.getBoundingClientRect();
    let x = clientX - boardRect.left - draggedOffset.x;
    let y = clientY - boardRect.top - draggedOffset.y;

    // Clamping estrito: peça sempre 100% visível no board, mas permite mover livremente
    x = Math.max(0, Math.min(board.offsetWidth - currentPieceSize, x));
    y = Math.max(0, Math.min(board.offsetHeight - currentPieceSize, y));

    // Usa transform para performance suave (sem lag)
    draggedPiece.style.transform = `translate(${x}px, ${y}px)`;
    draggedPiece.style.left = "0px"; // Base para transform
    draggedPiece.style.top = "0px";

    // Sem highlight ou rotação — só move
  });
}

// Inicia drag (mouse ou touch) — começa exatamente onde clicou
function startDrag(e) {
  e.preventDefault(); // Previne seleção/scroll
  if (
    draggedPiece ||
    isDragging ||
    e.currentTarget.classList.contains("snapped")
  )
    return;

  isDragging = true;
  draggedPiece = e.currentTarget;
  draggedPiece.classList.add("dragging");
  draggedPiece.classList.remove("in-bank");

  let clientX = e.clientX;
  let clientY = e.clientY;
  if (e.touches && e.touches.length > 0) {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  }

  const rect = draggedPiece.getBoundingClientRect();
  draggedOffset.x = clientX - rect.left;
  draggedOffset.y = clientY - rect.top;

  // Move para board se necessário, e posiciona imediatamente no ponto exato do clique
  if (draggedPiece.parentNode !== board) {
    board.appendChild(draggedPiece);
    draggedPiece.style.position = "absolute";
    draggedPiece.style.width = `${pieceSize}px`;
    draggedPiece.style.height = `${pieceSize}px`;
    draggedPiece.style.zIndex = "10";
    draggedPiece.style.transform = "none"; // Reset transform
    // Calcula posição inicial livre, sem forçar borda
    const boardRect = board.getBoundingClientRect();
    let initX = clientX - boardRect.left - draggedOffset.x;
    let initY = clientY - boardRect.top - draggedOffset.y;
    // Clamp inicial pra não sair do board
    initX = Math.max(0, Math.min(board.offsetWidth - pieceSize, initX));
    initY = Math.max(0, Math.min(board.offsetHeight - pieceSize, initY));
    draggedPiece.style.left = `${initX}px`;
    draggedPiece.style.top = `${initY}px`;
  }

  // Listeners para mouse
  document.addEventListener("mousemove", onMouseDrag);
  document.addEventListener("mouseup", endDrag);
  // Listeners para touch
  document.addEventListener("touchmove", onTouchDrag, { passive: false });
  document.addEventListener("touchend", endDrag, { passive: false });
}

// Wrapper para drag mouse
function onMouseDrag(e) {
  e.preventDefault();
  dragUpdate(pieceSize, e.clientX, e.clientY);
}

// Wrapper para drag touch
function onTouchDrag(e) {
  e.preventDefault();
  if (e.touches && e.touches.length > 0) {
    dragUpdate(pieceSize, e.touches[0].clientX, e.touches[0].clientY);
  }
}

// Finaliza drag e verifica snap (sem animação)
function endDrag(e) {
  e?.preventDefault();
  if (!draggedPiece) return;

  cancelAnimationFrame(rafId);

  isDragging = false;
  draggedPiece.classList.remove("dragging");

  const index = parseInt(draggedPiece.dataset.index);
  const { x: correctX, y: correctY } = getCorrectPosition(index);
  // Pega posição final (considerando transform)
  const style = getComputedStyle(draggedPiece);
  const matrix = new DOMMatrix(style.transform || "none");
  const currentX = parseFloat(draggedPiece.style.left || 0) + matrix.m41;
  const currentY = parseFloat(draggedPiece.style.top || 0) + matrix.m42;
  const dist = Math.sqrt(
    (currentX + pieceSize / 2 - correctX - pieceSize / 2) ** 2 +
      (currentY + pieceSize / 2 - correctY - pieceSize / 2) ** 2
  );

  const piecesGrid = piecesArea.querySelector(".pieces-grid");

  if (dist < threshold) {
    // Snap simples, sem animação
    draggedPiece.style.left = `${correctX}px`;
    draggedPiece.style.top = `${correctY}px`;
    draggedPiece.style.transform = "none";
    draggedPiece.classList.add("snapped");
    draggedPiece.style.cursor = "default";
    // Remove listeners pra não arrastar mais
    draggedPiece.removeEventListener("mousedown", startDrag);
    draggedPiece.removeEventListener("touchstart", startDrag);
  } else {
    // Retorna ao banco e reordena por index
    draggedPiece.classList.add("in-bank");
    draggedPiece.style.width = "100%";
    draggedPiece.style.height = "auto";
    draggedPiece.style.aspectRatio = "1 / 1";
    draggedPiece.style.position = "static";
    draggedPiece.style.transform = "none";
    draggedPiece.style.left = "";
    draggedPiece.style.top = "";
    piecesGrid.appendChild(draggedPiece);
    // Reordena filhos do grid por dataset.index
    Array.from(piecesGrid.children)
      .sort((a, b) => parseInt(a.dataset.index) - parseInt(b.dataset.index))
      .forEach((child) => piecesGrid.appendChild(child));
    // Re-adiciona listeners
    draggedPiece.addEventListener("mousedown", startDrag);
    draggedPiece.addEventListener("touchstart", startDrag, { passive: false });
    draggedPiece.classList.remove("snapped");
  }

  // Cleanup listeners
  document.removeEventListener("mousemove", onMouseDrag);
  document.removeEventListener("touchmove", onTouchDrag);
  document.removeEventListener("mouseup", endDrag);
  document.removeEventListener("touchend", endDrag);
  draggedPiece = null;
  updateProgress();
  checkWin();
}

// Verifica vitória
function checkWin() {
  const allSnapped = pieces.every((piece) =>
    piece.classList.contains("snapped")
  );
  if (allSnapped) {
    message.style.opacity = "0";
    setTimeout(() => {
      message.textContent = `Parabéns! Você montou "${
        images[paintingSelect.value].name
      }"!`;
      message.style.opacity = "1";
    }, 300);
  }
}

// Evento do botão Iniciar
startBtn.addEventListener("click", async () => {
  const selectedIndex = parseInt(paintingSelect.value);
  currentImageSrc = images[selectedIndex].src;
  message.textContent = "Processando imagem...";
  resetBtn.style.display = "inline-block";
  await createPieces();
  message.textContent = "Arraste as peças do banco para o board!";
});

// Evento do botão Reset
resetBtn.addEventListener("click", async () => {
  await createPieces();
  message.textContent = "Jogo reiniciado! Arraste as peças.";
  resetBtn.style.display = "none";
  progress.style.display = "none";
});

// Previne drag nativo no board e áreas
board.addEventListener("dragstart", (e) => e.preventDefault());
piecesArea.addEventListener("dragstart", (e) => e.preventDefault());
