const express = require('express');
const socket = require('socket.io');
const http = require('http');
const { Chess } = require('chess.js');
const path = require('path');

const app = express();

const server = http.createServer(app);
const io = socket(server);

const chess = new Chess();

let players = {};
let currentPlayer = "w";
let capturedPieces = { white: [], black: [] };

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.render('index', {title: 'Chess Game'});
});

io.on("connection", function(uniquesocket){
    console.log("connected");
    
    if(!players.white){
        players.white = uniquesocket.id;
        uniquesocket.emit("playerRole","w");
    }
    else if(!players.black){
        players.black = uniquesocket.id;
        uniquesocket.emit("playerRole","b");
    }
    else{
        uniquesocket.emit("spectatorRole");
    }

    uniquesocket.on("disconnect", function(){
        
        if(uniquesocket.id == players.white){
            delete players.white;
        }
        else if(uniquesocket.id == players.black){
            delete players.black;
        }

    });

    uniquesocket.on("move",(move)=>{
        try {

            if(chess.turn()== 'w' && uniquesocket.id !== players.white)return;
            if(chess.turn()== 'b' && uniquesocket.id !== players.black)return;

            let result = chess.move(move);
            if (result) {
                // Track captured pieces
                if (result.captured) {
                    const capturingPlayer = result.color === 'w' ? 'white' : 'black';
                    capturedPieces[capturingPlayer].push(result.captured);
                    io.emit('capturedPieces', capturedPieces);
                }

                currentPlayer = chess.turn();
                io.emit("move", move);
                io.emit('boardState', chess.fen());

                // Check for checkmate
                if (chess.isCheckmate()) {
                    const winner = result.color === 'w' ? 'White' : 'Black';
                    io.emit('checkmate', { winner: winner });
                }
                // Check for check
                else if (chess.isCheck()) {
                    io.emit('check');
                }
            }
            else{
                console.log("Invalid Move : ", move);
                uniquesocket.emit("invalidMove", move);
            }

        } catch (error) {

            console.log(error);
            uniquesocket.emit("Invalid Move :", move);

        }
    })

});



server.listen(3000, function(){
    console.log('Listening on port 3000');
})