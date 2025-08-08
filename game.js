const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let player = { x: 50, y: 180, width: 50, height: 40, speed: 0 };
let finishLine = 750;
let isFinished = false;

// Draw function
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Finish line
  ctx.fillStyle = 'white';
  ctx.fillRect(finishLine, 0, 10, canvas.height);

  // Player boat
  ctx.fillStyle = 'brown';
  ctx.fillRect(player.x, player.y, player.width, player.height);

  if (isFinished) {
    ctx.fillStyle = 'yellow';
    ctx.font = '30px Arial';
    ctx.fillText('Finish!', canvas.width / 2 - 50, canvas.height / 2);
  }
}

// Update function
function update() {
  if (!isFinished) {
    player.x += player.speed;
    if (player.x + player.width >= finishLine) {
      isFinished = true;
    }
  }
}

// Game loop
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Controls (spacebar to paddle)
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !isFinished) {
    player.speed += 2;
  }
});

document.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    player.speed = 0;
  }
});

gameLoop();