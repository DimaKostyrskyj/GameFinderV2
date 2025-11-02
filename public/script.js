class GameFinderAI {
    constructor() {
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.results = document.getElementById('results');
        this.gamesList = document.getElementById('gamesList');
        this.errorMessage = document.getElementById('errorMessage');
        this.btnText = document.querySelector('.btn-text');
        this.loadingSpinner = document.querySelector('.loading-spinner');
        
        this.API_URL = '/api/deepseek';
        
        this.initEventListeners();
        console.log('GameFinderAI initialized');
    }
    
    initEventListeners() {
        console.log('Setting up event listeners');
        
        this.searchBtn.addEventListener('click', () => {
            console.log('Search button clicked');
            this.searchGames();
        });
        
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                console.log('Enter key pressed');
                this.searchGames();
            }
        });
        
        document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const text = chip.getAttribute('data-text');
                console.log('Chip clicked:', text);
                this.searchInput.value = text;
                this.searchGames();
            });
        });
        
        console.log('Event listeners setup complete');
    }
    
    async searchGames() {
        const query = this.searchInput.value.trim();
        console.log('Searching for:', query);
        
        if (!query) {
            this.showError('Пожалуйста, опишите ваше настроение для поиска игр');
            return;
        }
        
        this.setLoading(true);
        this.hideError();
        this.hideResults();
        
        try {
            console.log('Sending request to:', this.API_URL);
            const response = await this.fetchGames(query);
            console.log('Response received, games count:', response.games.length);
            this.displayGames(response.games, response.ai_analysis);
        } catch (error) {
            console.error('Search error:', error);
            this.showError('Не удалось найти игры. Проверьте подключение к интернету.');
        } finally {
            this.setLoading(false);
        }
    }
    
    async fetchGames(query) {
        console.log('Fetching games with AI for query:', query);

        const response = await fetch(this.API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                query: query
            })
        });

        console.log('Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log('AI response received');
        
        return data;
    }
    
    displayGames(games, aiAnalysis) {
        console.log('Displaying games:', games.length, 'games');
        
        if (!games || games.length === 0) {
            this.showError('По вашему запросу ничего не найдено. Попробуйте изменить описание.');
            return;
        }
        
        let html = '';
        
        // Добавляем детальный анализ от нейросети
        if (aiAnalysis) {
            html += `
                <div class="ai-analysis detailed-analysis">
                    <h3>🤖 Детальный анализ нейросети:</h3>
                    <div class="analysis-content">
                        <p>${aiAnalysis}</p>
                    </div>
                    <div class="games-count">🎮 Найдено игр: ${games.length}</div>
                </div>
            `;
        }
        
        // Показываем все игры
         html += games.map((game, index) => `
        <div class="game-card detailed-card" style="animation-delay: ${index * 0.05}s">
            <div class="game-header">
                <h3 class="game-title">${game.title}</h3>
                <div class="game-meta-header">
                    ${game.rating ? `<span class="game-rating">★ ${game.rating}</span>` : ''}
                    ${game.year ? `<span class="game-year">${game.year}</span>` : ''}
                    ${game.difficulty ? `<span class="game-difficulty" data-difficulty="${game.difficulty}">${game.difficulty}</span>` : ''}
                </div>
            </div>
                <div class="game-genre">${game.genre}</div>
                <p class="game-description">${game.description}</p>
                ${game.why_match ? `<div class="why-match">🎯 <strong>Почему подходит:</strong> ${game.why_match}</div>` : ''}
                <div class="game-details">
                    ${game.platforms ? `<div class="detail-item"><span>🎮 Платформы:</span> ${game.platforms}</div>` : ''}
                    ${game.playtime ? `<div class="detail-item"><span>⏱️ Время прохождения:</span> ${game.playtime}</div>` : ''}
                    ${game.difficulty ? `<div class="detail-item"><span>🎯 Сложность:</span> ${game.difficulty}</div>` : ''}
                </div>
            </div>
        `).join('');
        
        this.gamesList.innerHTML = html;
        this.showResults();
    }
    
    setLoading(loading) {
        if (loading) {
            this.searchBtn.disabled = true;
            this.btnText.classList.add('hidden');
            this.loadingSpinner.classList.remove('hidden');
            this.searchBtn.querySelector('.btn-text').textContent = '🎯 Нейросеть ищет...';
        } else {
            this.searchBtn.disabled = false;
            this.btnText.classList.remove('hidden');
            this.loadingSpinner.classList.add('hidden');
            this.searchBtn.querySelector('.btn-text').textContent = '🎯 Найти игры';
        }
    }
    
    showResults() {
        this.results.classList.remove('hidden');
    }
    
    hideResults() {
        this.results.classList.add('hidden');
    }
    
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.classList.remove('hidden');
    }
    
    hideError() {
        this.errorMessage.classList.add('hidden');
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing GameFinderAI');
    new GameFinderAI();
});