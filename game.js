let player1 = document.getElementById("player1");
let player2 = document.getElementById("player2");
let winnerText = document.getElementById("winner");

let p1Pos = 0;
let p2Pos = 0;
const finishX = document.querySelector(".race-track").offsetWidth - 70;
let gameOver = false;

document.addEventListener("keydown", (e) => {
    if (gameOver) return;

    if (e.key.toLowerCase() === "a") {
        p1Pos += 10;
        player1.style.left = p1Pos + "px";
    }
    if (e.key.toLowerCase() === "l") {
        p2Pos += 10;
        player2.style.left = p2Pos + "px";
    }

    checkWinner();
});

function checkWinner() {
    if (p1Pos >= finishX) {
        winnerText.textContent = "🏆 Player 1 Menang!";
        gameOver = true;
    } else if (p2Pos >= finishX) {
        winnerText.textContent = "🏆 Player 2 Menang!";
        gameOver = true;
    }
}
