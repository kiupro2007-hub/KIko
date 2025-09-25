const cube = document.getElementById('cube');

// Estado inicial posición y velocidad
let posX = Math.random() * (window.innerWidth - cube.offsetWidth);
let posY = Math.random() * (window.innerHeight - cube.offsetHeight);
let velocityX = 0;
let velocityY = 0;

let rotationX = 0;
let rotationY = 0;

let isDragging = false;
let lastMouseX, lastMouseY;
let lastMoveTime = 0;
let lastMoveX = 0;
let lastMoveY = 0;

// WebSocket conexión (modifica IP aquí si no es localhost)
const ws = new WebSocket('ws://' + window.location.host);

ws.onopen = () => {
  console.log('WebSocket conectado');
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === 'state' && !isDragging) {
    const data = msg.data;
    // Actualizar estado solo si no estás arrastrando
    posX = data.posX;
    posY = data.posY;
    velocityX = data.velocityX;
    velocityY = data.velocityY;
    rotationX = data.rotationX;
    rotationY = data.rotationY;
    cube.style.left = posX + 'px';
    cube.style.top = posY + 'px';
    cube.style.transform = `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;
  }
};

function sendState() {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'update',
      data: {
        posX, posY,
        velocityX, velocityY,
        rotationX, rotationY
      }
    }));
  }
}

function animate() {
  if (!isDragging) {
    posX += velocityX;
    posY += velocityY;

    const maxX = window.innerWidth - cube.offsetWidth;
    const maxY = window.innerHeight - cube.offsetHeight;

    if (posX < 0) {
      posX = 0;
      velocityX = -velocityX;
    } else if (posX > maxX) {
      posX = maxX;
      velocityX = -velocityX;
    }

    if (posY < 0) {
      posY = 0;
      velocityY = -velocityY;
    } else if (posY > maxY) {
      posY = maxY;
      velocityY = -velocityY;
    }

    // Fricción
    velocityX *= 0.98;
    velocityY *= 0.98;

    if (Math.abs(velocityX) < 0.05) velocityX = 0;
    if (Math.abs(velocityY) < 0.05) velocityY = 0;

    cube.style.left = posX + 'px';
    cube.style.top = posY + 'px';

    // Enviar estado frecuentemente para sincronizar
    sendState();
  }

  cube.style.transform = `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;

  requestAnimationFrame(animate);
}

cube.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  lastMoveTime = performance.now();
  lastMoveX = e.clientX;
  lastMoveY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;

  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;

  rotationY += dx * 0.5;
  rotationX -= dy * 0.5;

  rotationX = Math.min(Math.max(rotationX, -90), 90);

  posX += dx;
  posY += dy;
  cube.style.left = posX + 'px';
  cube.style.top = posY + 'px';

  lastMouseX = e.clientX;
  lastMouseY = e.clientY;

  const now = performance.now();
  const dt = now - lastMoveTime;

  if (dt > 0) {
    velocityX = (e.clientX - lastMoveX) / dt * 16;
    velocityY = (e.clientY - lastMoveY) / dt * 16;
    lastMoveTime = now;
    lastMoveX = e.clientX;
    lastMoveY = e.clientY;
  }
});

window.addEventListener('mouseup', () => {
  if (isDragging) {
    isDragging = false;

    const minSpeed = 5;
    if (Math.abs(velocityX) < minSpeed) {
      velocityX = velocityX < 0 ? -minSpeed : minSpeed;
    }
    if (Math.abs(velocityY) < minSpeed) {
      velocityY = velocityY < 0 ? -minSpeed : minSpeed;
    }
  }
});

cube.addEventListener('dragstart', e => e.preventDefault());

animate();
