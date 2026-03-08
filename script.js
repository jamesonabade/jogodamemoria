document.addEventListener('DOMContentLoaded', () => {
    // Configurações de Texto e Valores (Centralizadas aqui)
    const config = {
        texts: {
            start: "Começar",
            playAgain: "Jogar Novamente",
            close: "Fechar",
            difficultyTitle: "Dificuldade",
            winTitle: "Parabéns!",
            winMessage: "Sua memória é de elefante!",
            loseTitle: "Tente Novamente!",
            loseMessage: "Os números escaparam da sua mente...",
            difficulties: [
                { label: "Fácil (100)", time: 100 },
                { label: "Médio (50)", time: 50 },
                { label: "Difícil (30)", time: 30 }
            ]
        },
        defaultDifficulty: 100
    };

    // Referências aos elementos do DOM
    const ticket = document.querySelector('.ticket');
    const startButton = document.querySelector('.start-button');
    const countdownElement = document.getElementById('countdown');
    const randomNumbersElement = document.getElementById('random-numbers');
    const gridContainer = document.querySelector('.grid-container');
    const gameModal = document.getElementById('game-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalMessage = document.getElementById('modal-message');
    const playAgainButton = document.getElementById('play-again-button');
    const returnMenuButton = document.getElementById('return-menu-button');
    const correctNumbersDisplay = document.getElementById('correct-numbers-display');
    const correctNumbersList = document.getElementById('correct-numbers-list');
    
    // Elementos de Dificuldade
    const menuButton = document.getElementById('menu-button');
    const difficultyModal = document.getElementById('difficulty-modal');
    const closeDifficulty = document.getElementById('close-difficulty');
    const difficultyOptionsContainer = document.getElementById('difficulty-options');
    const diffModalTitle = document.getElementById('diff-modal-title');
    const bgAudio = document.getElementById('bg-track');
    const toggleAudioBtn = document.getElementById('toggle-audio');
    const audioStatusText = document.getElementById('audio-status-text');
    const iconUnmuted = document.getElementById('icon-unmuted');
    const iconMuted = document.getElementById('icon-muted');

    // Estado do Jogo
    let correctNumbers = [];
    let userSelection = [];
    let displayTime = config.defaultDifficulty;
    let countdownInterval = null;
    let showNumbersTimeout = null;
    let isMuted = false;

    // --- Inicialização de Textos via JS ---
    function initTexts() {
        startButton.textContent = config.texts.start;
        playAgainButton.textContent = config.texts.playAgain;
        closeDifficulty.textContent = config.texts.close;
        diffModalTitle.textContent = config.texts.difficultyTitle;

        // Gerar botões de dificuldade
        difficultyOptionsContainer.innerHTML = '';
        config.texts.difficulties.forEach(diff => {
            const btn = document.createElement('button');
            btn.className = 'diff-btn';
            btn.textContent = diff.label;
            btn.setAttribute('data-time', diff.time);
            if (diff.time === displayTime) btn.classList.add('active');
            
            btn.addEventListener('click', () => {
                selectDifficulty(diff.time, btn);
            });
            difficultyOptionsContainer.appendChild(btn);
        });
    }

    // --- Lógica de Dificuldade ---
    function selectDifficulty(time, btnElement) {
        displayTime = time;
        console.log("Dificuldade selecionada:", displayTime);

        // Atualiza UI dos botões
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btnElement.classList.add('active');

        // Fecha modal e REINICIA o jogo imediatamente
        difficultyModal.classList.add('hidden');
        forceResetAndStart();
    }

    function forceResetAndStart() {
        // Limpa timers ativos
        if (countdownInterval) clearInterval(countdownInterval);
        if (showNumbersTimeout) clearTimeout(showNumbersTimeout);
        
        // Esconde elementos de UI
        countdownElement.classList.add('hidden');
        ticket.classList.remove('open-ticket');
        
        // Reinicia e começa
        resetGame();
        startGame();
    }

    // Abrir menu
    menuButton.addEventListener('click', () => {
        difficultyModal.classList.remove('hidden');
    });

    closeDifficulty.addEventListener('click', () => {
        difficultyModal.classList.add('hidden');
    });

    // Lógica de Mutar/Desmutar
    toggleAudioBtn.addEventListener('click', () => {
        isMuted = !isMuted;
        bgAudio.muted = isMuted;
        
        // Atualiza UI do botão
        if (isMuted) {
            toggleAudioBtn.classList.add('muted');
            iconUnmuted.classList.add('hidden');
            iconMuted.classList.remove('hidden');
            audioStatusText.textContent = "Música: OFF";
        } else {
            toggleAudioBtn.classList.remove('muted');
            iconUnmuted.classList.remove('hidden');
            iconMuted.classList.add('hidden');
            audioStatusText.textContent = "Música: ON";
            
            // Tenta dar play se estiver pausado (autoplay policy)
            if (bgAudio.paused) {
                bgAudio.play().catch(() => {});
            }
        }
    });

    // --- Lógica Principal do Jogo ---

    startButton.addEventListener('click', startGame);

    playAgainButton.addEventListener('click', () => {
        gameModal.classList.add('hidden');
        resetGame();
        startGame();
    });

    returnMenuButton.addEventListener('click', () => {
        gameModal.classList.add('hidden');
        resetGame();
        difficultyModal.classList.remove('hidden');
    });

    function startGame() {
        // Tentar iniciar áudio na primeira interação se não estiver tocando
        if (bgAudio && bgAudio.paused) {
            bgAudio.play().catch(e => console.log("Autoplay bloqueado:", e));
        }

        console.log("Jogo iniciado com tempo de exposição:", displayTime);
        startButton.classList.add('hidden'); // Esconde o botão ao iniciar
        
        let count = 3;
        updateCountdownUI(count);
        countdownElement.classList.remove('hidden');

        countdownInterval = setInterval(() => {
            count--;
            if (count > 0) {
                updateCountdownUI(count);
            } else {
                clearInterval(countdownInterval);
                countdownElement.classList.add('hidden');
                showNumbers();
            }
        }, 1000);
    }

    function updateCountdownUI(count) {
        countdownElement.textContent = count;
        // Remove as classes de cor anteriores
        countdownElement.classList.remove('red', 'yellow', 'green');
        
        // Aplica a nova cor baseada no número
        if (count === 3) countdownElement.classList.add('red');
        else if (count === 2) countdownElement.classList.add('yellow');
        else if (count === 1) countdownElement.classList.add('green');
    }

    function showNumbers() {
        correctNumbers = generateUniqueNumbers(3, 1, 9);
        randomNumbersElement.textContent = correctNumbers.join(' ');
        ticket.classList.add('open-ticket');

        showNumbersTimeout = setTimeout(() => {
            ticket.classList.remove('open-ticket');
            renderButtons();
        }, displayTime); // Agora usa 100, 50 ou 30 ms
    }

    function generateUniqueNumbers(count, min, max, exclude = []) {
        const numbers = new Set();
        while (numbers.size < count) {
            const num = Math.floor(Math.random() * (max - min + 1)) + min;
            if (!exclude.includes(num)) {
                numbers.add(num);
            }
        }
        return Array.from(numbers);
    }

    function renderButtons() {
        const wrongNumbers = generateUniqueNumbers(3, 1, 9, correctNumbers);
        const allNumbers = [...correctNumbers, ...wrongNumbers];
        const shuffledNumbers = shuffleArray(allNumbers);

        gridContainer.innerHTML = '';
        shuffledNumbers.forEach(number => {
            const button = document.createElement('button');
            button.textContent = number;
            button.addEventListener('click', () => handleButtonClick(button, number));
            gridContainer.appendChild(button);
        });
        gridContainer.classList.remove('hidden');
    }

    function shuffleArray(array) {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }

    function handleButtonClick(button, number) {
        if (userSelection.length < 3) {
            userSelection.push(number);
            button.disabled = true;

            if (correctNumbers.includes(number)) {
                button.classList.add('correct');
            } else {
                button.classList.add('wrong');
            }

            if (userSelection.length === 3) {
                checkResult();
            }
        }
    }

    function checkResult() {
        const isWinner = userSelection.every(num => correctNumbers.includes(num));
        setTimeout(() => {
            if (isWinner) {
                modalTitle.textContent = config.texts.winTitle;
                modalMessage.textContent = config.texts.winMessage;
                correctNumbersDisplay.classList.add('hidden');
            } else {
                modalTitle.textContent = config.texts.loseTitle;
                modalMessage.textContent = config.texts.loseMessage;
                
                // Mostra os números corretos se o jogador perder
                correctNumbersList.textContent = correctNumbers.join(' ');
                correctNumbersDisplay.classList.remove('hidden');
            }
            gameModal.classList.remove('hidden');
        }, 500);
    }

    function resetGame() {
        userSelection = [];
        correctNumbers = [];
        gridContainer.classList.add('hidden');
        countdownElement.classList.add('hidden');
        countdownElement.classList.remove('red', 'yellow', 'green');
        startButton.classList.remove('hidden'); // Mostra o botão novamente
        startButton.disabled = false;
    }

    // Inicializa tudo
    initTexts();

    // Tentar iniciar áudio no primeiro clique global para garantir autoplay
    document.addEventListener('click', () => {
        if (bgAudio && bgAudio.paused) {
            bgAudio.play().catch(() => {});
        }
    }, { once: true });

    // Registrar Service Worker para PWA
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => console.log('Service Worker registrado!', reg))
                .catch(err => console.log('Erro ao registrar Service Worker:', err));
        });
    }
});
