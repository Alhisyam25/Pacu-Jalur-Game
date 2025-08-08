let p1Pos = 0, p2Pos = 0;
let timerInterval, startTime;
let gameOver = false;

const player1 = document.getElementById("player1");
const player2 = document.getElementById("player2");
const timerEl = document.getElementById("timer");
const positionEl = document.getElementById("position");
const winnerText = document.getElementById("winner");
const finalTimeText = document.getElementById("final-time");
const leaderboardList = document.getElementById("leaderboard-list");

const finishX = document.querySelector(".race-track").offsetWidth - 70;

// Start game
function startGame() {
    document.getElementById("start-screen").style.display = "none";
    document.getElementById("game-screen").style.display = "block";

    p1Pos = 0; p2Pos = 0; gameOver = false;
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 100);
}

// Update timer
function updateTimer() {
    let elapsed = Date.now() - startTime;
    let seconds = Math.floor(elapsed / 1000);
    let millis = Math.floor((elapsed % 1000) / 100);
    timerEl.textContent = `${seconds}:${millis}0`;
    positionEl.textContent = `P1: ${p1Pos}m | P2: ${p2Pos}m`;
}

// Controls
document.addEventListener("keydown", (e) => {
    if (gameOver) return;
    if (e.key.toLowerCase() === "a") {
        p1Pos += 2;
        player1.style.left = p1Pos + "px";
    }
    if (e.key.toLowerCase() === "l") {
        p2Pos += 2;
        player2.style.left = p2Pos + "px";
    }
    checkWinner();
});

// Winner check
function checkWinner() {
    if (p1Pos >= finishX) endGame("Player 1");
    if (p2Pos >= finishX) endGame("Player 2");
}

function endGame(winner) {
    clearInterval(timerInterval);
    gameOver = true;
    document.getElementById("game-screen").style.display = "none";
    document.getElementById("finish-screen").style.display = "block";

    let elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    winnerText.textContent = `🏆 ${winner} Menang!`;
    finalTimeText.textContent = `Waktu: ${elapsed} detik`;
    saveScore(winner, elapsed);
}

// Leaderboard
function saveScore(name, time) {
    let scores = JSON.parse(localStorage.getItem("pacuJalur_leaderboard")) || [];
    scores.push({ name, time });
    scores.sort((a, b) => a.time - b.time);
    localStorage.setItem("pacuJalur_leaderboard", JSON.stringify(scores.slice(0, 5)));
}

function showLeaderboard() {
    document.getElementById("start-screen").style.display = "none";
    document.getElementById("finish-screen").style.display = "none";
    document.getElementById("leaderboard-screen").style.display = "block";

    leaderboardList.innerHTML = "";
    let scores = JSON.parse(localStorage.getItem("pacuJalur_leaderboard")) || [];
    scores.forEach(s => {
        let li = document.createElement("li");
        li.textContent = `${s.name} - ${s.time}s`;
        leaderboardList.appendChild(li);
    });
}

function backToMenu() {
    document.getElementById("leaderboard-screen").style.display = "none";
    document.getElementById("start-screen").style.display = "block";
}

function restartGame() {
    document.getElementById("finish-screen").style.display = "none";
    startGame();
}

function showHowTo() {
    alert("Player 1: Tekan 'A' untuk mendayung\nPlayer 2: Tekan 'L' untuk mendayung\nSiapa yang mencapai finish lebih dulu menang!");
}
