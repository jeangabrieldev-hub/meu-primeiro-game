import { showView, saveScore } from './app.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('current-score');
const gameOverModal = document.getElementById('game-over-modal');
const finalScoreDisplay = document.getElementById('final-score');
const savingStatus = document.getElementById('saving-status');

const startGameBtn = document.getElementById('start-game-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const backToMenuBtn = document.getElementById('back-to-menu-btn');
const menuView = document.getElementById('menu-view');
const gameView = document.getElementById('game-view');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

console.log("game.js loaded. gameView:", gameView, "canvas:", canvas);

// Game State
let animationId;
let isGameOver = false;
let score = 0;
let speed = 5;

// Car Configuration
const carWidth = 50;
const carHeight = 80;
let player = {
    x: canvas.width / 2 - carWidth / 2,
    y: canvas.height - carHeight - 20,
    width: carWidth,
    height: carHeight,
    color: '#00ff00',
    speed: 7,
    dx: 0
};

// Obstacles Configuration
let obstacles = [];
const obstacleColors = ['#ff00ff', '#ff0000', '#00ffff', '#ffff00'];
const roadWidth = 600;
const roadLeftEdge = (canvas.width - roadWidth) / 2;
const roadRightEdge = roadLeftEdge + roadWidth;

// Input Handling
let keys = {};

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// Mobile / Touch Controls
btnLeft.addEventListener('touchstart', (e) => { e.preventDefault(); keys['ArrowLeft'] = true; }, {passive: false});
btnLeft.addEventListener('touchend', (e) => { e.preventDefault(); keys['ArrowLeft'] = false; }, {passive: false});
btnLeft.addEventListener('mousedown', (e) => { keys['ArrowLeft'] = true; });
btnLeft.addEventListener('mouseup', (e) => { keys['ArrowLeft'] = false; });
btnLeft.addEventListener('mouseleave', (e) => { keys['ArrowLeft'] = false; });

btnRight.addEventListener('touchstart', (e) => { e.preventDefault(); keys['ArrowRight'] = true; }, {passive: false});
btnRight.addEventListener('touchend', (e) => { e.preventDefault(); keys['ArrowRight'] = false; }, {passive: false});
btnRight.addEventListener('mousedown', (e) => { keys['ArrowRight'] = true; });
btnRight.addEventListener('mouseup', (e) => { keys['ArrowRight'] = false; });
btnRight.addEventListener('mouseleave', (e) => { keys['ArrowRight'] = false; });


function initGame() {
    player.x = canvas.width / 2 - player.width / 2;
    obstacles = [];
    score = 0;
    speed = 5;
    isGameOver = false;
    scoreDisplay.textContent = '0';
    gameOverModal.classList.add('hidden');
    
    // Initial obstacles
    spawnObstacle();
    
    showView(gameView);
    gameLoop();
}

function spawnObstacle() {
    const obstacleWidth = 50;
    const obstacleHeight = 80;
    
    // Spawn within road boundaries
    const minX = roadLeftEdge + 10;
    const maxX = roadRightEdge - obstacleWidth - 10;
    const x = Math.random() * (maxX - minX) + minX;
    
    const color = obstacleColors[Math.floor(Math.random() * obstacleColors.length)];
    
    obstacles.push({
        x,
        y: -obstacleHeight, // Start above the screen
        width: obstacleWidth,
        height: obstacleHeight,
        color
    });
}

function drawBackground() {
    // Clear canvas
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw Grass/Sides
    ctx.fillStyle = '#113311';
    ctx.fillRect(0, 0, roadLeftEdge, canvas.height);
    ctx.fillRect(roadRightEdge, 0, canvas.width - roadRightEdge, canvas.height);
    
    // Draw Road
    ctx.fillStyle = '#222';
    ctx.fillRect(roadLeftEdge, 0, roadWidth, canvas.height);
    
    // Draw Lane Markings (moving)
    ctx.fillStyle = '#fff';
    const numLanes = 3;
    const laneWidth = roadWidth / numLanes;
    
    const dashHeight = 40;
    const gapHeight = 40;
    const totalPatternHeight = dashHeight + gapHeight;
    // Offset based on score to simulate movement
    const offset = score % totalPatternHeight;
    
    for(let i = 1; i < numLanes; i++) {
        const xPos = roadLeftEdge + i * laneWidth;
        for(let y = -totalPatternHeight + offset; y < canvas.height; y += totalPatternHeight) {
             ctx.fillRect(xPos - 5, y, 10, dashHeight);
        }
    }
}

function drawCar(car) {
    ctx.fillStyle = car.color;
    ctx.fillRect(car.x, car.y, car.width, car.height);
    
    // Simple car roof
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(car.x + 10, car.y + 20, car.width - 20, car.height - 40);
    
    // Wheels
    ctx.fillStyle = '#555';
    ctx.fillRect(car.x - 5, car.y + 10, 5, 20); // Top Left
    ctx.fillRect(car.x + car.width, car.y + 10, 5, 20); // Top Right
    ctx.fillRect(car.x - 5, car.y + car.height - 30, 5, 20); // Bottom Left
    ctx.fillRect(car.x + car.width, car.y + car.height - 30, 5, 20); // Bottom Right
}

function update() {
    // Player Movement
    if (keys['ArrowLeft'] || keys['KeyA']) {
        player.x -= player.speed;
    }
    if (keys['ArrowRight'] || keys['KeyD']) {
        player.x += player.speed;
    }
    
    // Boundaries Constraints
    if (player.x < roadLeftEdge) player.x = roadLeftEdge;
    if (player.x + player.width > roadRightEdge) player.x = roadRightEdge - player.width;
    
    // Update Obstacles
    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        
        // Move obstacle down
        obs.y += speed;
        
        // Collision Detection (AABB)
        if (player.x < obs.x + obs.width &&
            player.x + player.width > obs.x &&
            player.y < obs.y + obs.height &&
            player.y + player.height > obs.y) {
            
            // Wait, Game Over
            endGame();
        }
        
        // Remove off-screen obstacles + increase score
        if (obs.y > canvas.height) {
            obstacles.splice(i, 1);
            i--;
        }
    }
    
    // Spawn new obstacles randomly
    if (Math.random() < 0.02 + (score/100000)) { // Spawns get slightly more frequent
        spawnObstacle();
    }
    
    // Increase Score and Speed
    score += speed / 5;
    scoreDisplay.textContent = Math.floor(score);
    
    // Slowly increase speed
    if (score % 500 < 5) {
        speed += 0.01;
    }
}

function draw() {
    drawBackground();
    
    // Draw Obstacles
    obstacles.forEach(obs => drawCar(obs));
    
    // Draw Player
    drawCar(player);
}

function gameLoop() {
    if (isGameOver) return;
    
    update();
    draw();
    
    animationId = requestAnimationFrame(gameLoop);
}

async function endGame() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    
    const finalScoreValue = Math.floor(score);
    finalScoreDisplay.textContent = finalScoreValue;
    gameOverModal.classList.remove('hidden');
    savingStatus.textContent = "Saving score...";
    
    try {
        await saveScore(finalScoreValue);
        savingStatus.textContent = "Score saved! Check the leaderboard.";
    } catch (e) {
        savingStatus.textContent = "Failed to save score.";
    }
}

// Button Listeners
console.log("Adding click listener to startGameBtn", startGameBtn);
startGameBtn.addEventListener('click', () => {
    console.log("START RACE clicked!");
    initGame();
});

playAgainBtn.addEventListener('click', () => {
    initGame();
});

backToMenuBtn.addEventListener('click', () => {
    gameOverModal.classList.add('hidden');
    showView(menuView);
});