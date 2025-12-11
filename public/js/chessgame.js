const socket = io();
const chess = new Chess();
const boardElement = document.querySelector('.chessboard');

let draggedPiece = null;
let sourceSquare = null;
let playerRole = null;

const updateTurnIndicator = () => {
    const turnElement = document.getElementById('turn-indicator');
    const currentTurn = chess.turn();
    const turnText = currentTurn === 'w' ? 'White' : 'Black';
    const turnColor = currentTurn === 'w' ? 'text-white' : 'text-gray-400';
    
    turnElement.textContent = `${turnText}'s turn`;
    turnElement.className = `text-xl mb-2 h-6 ${turnColor}`;
};

const renderBoard = () => {

    const board = chess.board();
    boardElement.innerHTML = ''; // Clear the board
    updateTurnIndicator();

    board.forEach((row, rowIndex) => {

        row.forEach((square, squareIndex) => {

            const squareElement = document.createElement('div');

            squareElement.classList.add(
                'square',
                (rowIndex + squareIndex) % 2 === 0 ? 'light' : 'dark'
            );

            squareElement.dataset.row = rowIndex;
            squareElement.dataset.col = squareIndex;

            if (square) {

                const pieceElement = document.createElement('div');
                pieceElement.classList.add(
                    'piece',
                    square.color === 'w' ? 'white' : 'black'
                );

                pieceElement.innerText = getpieceUnicode(square);
                pieceElement.draggable = playerRole === square.color;

                pieceElement.addEventListener("dragstart", (e) => {
                    if (pieceElement.draggable) {
                        draggedPiece = pieceElement;
                        sourceSquare = { row: rowIndex, col: squareIndex };
                        e.dataTransfer.setData("text/plain", "");
                    }
                });

                pieceElement.addEventListener("dragend", () => {
                    draggedPiece = null;
                    sourceSquare = null;
                });

                squareElement.appendChild(pieceElement);

            }

            squareElement.addEventListener("dragover", function (e) {
                e.preventDefault();
            });

            squareElement.addEventListener("drop", function (e) {
                e.preventDefault();

                if (draggedPiece) {
                    const targetSquare = {
                        row: parseInt(squareElement.dataset.row),
                        col: parseInt(squareElement.dataset.col)
                    };

                    if (sourceSquare.row !== targetSquare.row || sourceSquare.col !== targetSquare.col) {
                        handleMove(sourceSquare, targetSquare);
                    }
                }
            });

            boardElement.appendChild(squareElement);

        });
    });
};

const handleMove = (source, target) => {

    const move ={
        from:`${String.fromCharCode(97 + source.col)}${8 - source.row}`,
        to: `${String.fromCharCode(97 + target.col)}${8 - target.row}`,
        promotion: 'q'
    }

    socket.emit("move", move);

};

const getpieceUnicode = (piece) => {
    const unicodePieces = {
        
        'p': '♟',
        'r': '♜',
        'n': '♞',
        'b': '♝',
        'q': '♛',
        'k': '♚',
        'P': '♙',
        'R': '♖',
        'N': '♘',
        'B': '♗',
        'Q': '♕',
        'K': '♔',
        
    };

    return unicodePieces[piece.type] || "";

};

socket.on("playerRole", (role) => {
    playerRole = role;
    if (role === 'b') {
        boardElement.classList.add('flipped');
    } else {
        boardElement.classList.remove('flipped');
    }
    renderBoard();
});

socket.on("spectatorRole", function() {
    playerRole = null;
    boardElement.classList.remove('flipped');
    renderBoard();
});

socket.on("boardState", function(fen) {
    chess.load(fen);
    renderBoard();

});

socket.on("move", function(move) {
    chess.move(move);
    renderBoard();
});

socket.on("checkmate", function(data) {
    const statusElement = document.getElementById('game-status');
    const turnElement = document.getElementById('turn-indicator');
    statusElement.textContent = `Checkmate! ${data.winner} wins!`;
    statusElement.classList.add('text-yellow-400');
    turnElement.textContent = ''; // Hide turn indicator
});

socket.on("check", function() {
    const statusElement = document.getElementById('game-status');
    statusElement.textContent = 'Check!';
    statusElement.classList.add('text-red-400');
    setTimeout(() => {
        statusElement.textContent = '';
        statusElement.classList.remove('text-red-400');
    }, 2000);
});

socket.on("capturedPieces", function(capturedPieces) {
    const whiteCapturedElement = document.getElementById('white-captured');
    const blackCapturedElement = document.getElementById('black-captured');
    
    whiteCapturedElement.innerHTML = capturedPieces.white.map(piece => getpieceUnicodeByType(piece)).join(' ');
    blackCapturedElement.innerHTML = capturedPieces.black.map(piece => getpieceUnicodeByType(piece)).join(' ');
});

const getpieceUnicodeByType = (pieceType) => {
    const unicodePieces = {
        'p': '♟',
        'r': '♜',
        'n': '♞',
        'b': '♝',
        'q': '♛',
        'k': '♚'
    };
    return unicodePieces[pieceType] || "";
};

renderBoard();
