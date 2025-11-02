from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import requests
import json
from typing import List, Optional
import asyncio

app = FastAPI(title="GameFinder AI API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DeepSeek Configuration
DEEPSEEK_API_KEY = os.getenv("sk-7f36fac6978e4df0b3ee1e97534d5fc4")
DEEPSEEK_API_URL = "https://api.deepseek.com"

class SearchRequest(BaseModel):
    query: str
    use_ai: bool = True

class Game(BaseModel):
    title: str
    genre: str
    description: str
    rating: Optional[str] = None
    year: Optional[str] = None
    platforms: Optional[str] = None
    why_match: Optional[str] = None

class SearchResponse(BaseModel):
    games: List[Game]
    ai_analysis: Optional[str] = None

@app.get("/")
async def root():
    return {"message": "GameFinder AI API is running", "ai_provider": "DeepSeek"}

@app.get("/health")
async def health_check():
    return {
        "status": "healthy", 
        "ai_enabled": bool(DEEPSEEK_API_KEY),
        "ai_provider": "DeepSeek"
    }

@app.post("/api/search", response_model=SearchResponse)
async def search_games(request: SearchRequest):
    try:
        print(f"🎮 DeepSeek Search query: {request.query}")
        
        if not DEEPSEEK_API_KEY:
            return SearchResponse(
                games=[],
                ai_analysis="AI temporarily unavailable"
            )
        
        # Получаем игры от DeepSeek
        games = await find_games_with_deepseek(request.query)
        
        return SearchResponse(
            games=games,
            ai_analysis=f"DeepSeek подобрал игры по вашему запросу: '{request.query}'"
        )
        
    except Exception as e:
        print(f"❌ Search error: {e}")
        return SearchResponse(
            games=[],
            ai_analysis="Произошла ошибка при поиске игр"
        )

async def find_games_with_deepseek(query: str) -> List[Game]:
    """Ищет игры в интернете через DeepSeek"""
    try:
        prompt = f"""
        Пользователь ищет видеоигру по описанию: "{query}"
        
        Твоя задача: найти и порекомендовать КОНКРЕТНЫЕ СУЩЕСТВУЮЩИЕ игры которые максимально подходят под этот запрос.
        
        Верни ответ ТОЛЬКО в формате JSON с массивом игр:
        
        {{
            "games": [
                {{
                    "title": "Название игры",
                    "genre": "Жанры",
                    "description": "Подробное описание игры",
                    "rating": "Рейтинг если известен",
                    "year": "Год выхода",
                    "platforms": "Платформы (PC, PS5, Xbox и т.д.)",
                    "why_match": "Почему эта игра подходит под запрос пользователя"
                }}
            ]
        }}
        
        ТРЕБОВАНИЯ:
        - Верни ровно 6 игр
        - Используй только реально существующие популярные игры
        - Указывай точные названия и детали
        - Объясни почему каждая игра подходит под запрос
        - Учитывай современные игры и классику
        - Если запрос абстрактный, подбери игры по настроению
        """
        
        headers = {
            "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            "Content-Type": "application/json"
        }
        
        data = {
            "model": "deepseek-chat",
            "messages": [
                {
                    "role": "system", 
                    "content": "Ты эксперт по видеоиграм. Ты ищешь реально существующие игры в интернете и подбираешь их по запросам пользователей. Всегда возвращай валидный JSON."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            "temperature": 0.8,
            "max_tokens": 2000,
            "stream": False
        }
        
        print(f"🌐 Sending request to DeepSeek...")
        
        response = requests.post(
            DEEPSEEK_API_URL,
            headers=headers,
            json=data,
            timeout=45
        )
        
        print(f"📡 DeepSeek Response Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            # Очищаем ответ от markdown
            content = content.replace('```json', '').replace('```', '').strip()
            
            print(f"✅ Raw DeepSeek Response: {content}")
            
            try:
                result_data = json.loads(content)
                games_data = result_data.get("games", [])
                
                # Преобразуем в наши модели
                games = []
                for game_data in games_data[:6]:  # Берем до 6 игр
                    game = Game(
                        title=game_data.get("title", "Неизвестно"),
                        genre=game_data.get("genre", "Не указан"),
                        description=game_data.get("description", "Описание отсутствует"),
                        rating=game_data.get("rating", "Не указан"),
                        year=game_data.get("year", "Не указан"),
                        platforms=game_data.get("platforms", "Не указаны"),
                        why_match=game_data.get("why_match", "Подходит под ваш запрос")
                    )
                    games.append(game)
                
                print(f"🎯 Found {len(games)} games via DeepSeek")
                return games
                
            except json.JSONDecodeError as e:
                print(f"❌ JSON parse error: {e}")
                return await get_fallback_games(query)
                
        else:
            print(f"❌ DeepSeek API error {response.status_code}: {response.text}")
            return await get_fallback_games(query)
            
    except Exception as e:
        print(f"❌ DeepSeek search error: {e}")
        return await get_fallback_games(query)

async def get_fallback_games(query: str) -> List[Game]:
    """Резервные игры если DeepSeek не работает"""
    print("🔄 Using fallback games")
    
    # Универсальные популярные игры как запасной вариант
    fallback_games = [
        Game(
            title="The Witcher 3: Wild Hunt",
            genre="RPG, Приключения",
            description="Эпическая RPG с открытым миром, глубоким сюжетом и охотой на чудовищ",
            rating="9.7/10",
            year="2015",
            platforms="PC, PS4, Xbox One, Switch",
            why_match="Имеет высокий рейтинг и подходит для любителей глубоких сюжетов"
        ),
        Game(
            title="Red Dead Redemption 2",
            genre="Приключения, Экшен",
            description="История банды на диком западе с огромным открытым миром",
            rating="9.8/10",
            year="2018", 
            platforms="PC, PS4, Xbox One",
            why_match="Отличная игра для погружения в атмосферу"
        ),
        Game(
            title="Elden Ring",
            genre="RPG, Соулс-лайк",
            description="Масштабная игра с открытым миром и сложными боями",
            rating="9.6/10",
            year="2022",
            platforms="PC, PS4, PS5, Xbox",
            why_match="Для любителей сложных вызовов и исследований"
        )
    ]
    
    return fallback_games

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 3000))
    uvicorn.run(app, host="0.0.0.0", port=port)