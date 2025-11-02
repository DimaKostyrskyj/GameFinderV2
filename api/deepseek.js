// /api/deepseek.js
export default async function handler(req, res) {
  // Разрешаем CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method === 'POST') {
    try {
      const { query } = req.body;
      
      if (!query) {
        return res.status(400).json({ error: 'Query is required' });
      }
      
      console.log('Received query:', query);
      
      // DeepSeek API call
      const deepseekResponse = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            {
              role: "system",
              content: `Ты эксперт по видеоиграм с доступом к актуальной информации о играх до 2024 года. 
              Твоя задача - подбирать релевантные игры по запросу пользователя.
              
              ВОЗВРАЩАЙ ТОЛЬКО JSON БЕЗ ЛИШНИХ СИМВОЛОВ:
              {
                "games": [
                  {
                    "title": "название игры (на русском)",
                    "genre": "основной жанр",
                    "description": "краткое описание 2-3 предложения на русском",
                    "rating": "рейтинг из 10",
                    "why_match": "конкретно почему подходит под запрос пользователя",
                    "year": "год выхода",
                    "platforms": "PC, PS5, Xbox Series X/S, Switch, Mobile"
                  }
                ],
                "ai_analysis": "анализ на русском почему подходят эти игры, 2-3 предложения"
              }
              
              ПРАВИЛА:
              - Подбирай 3 самые релевантные игры
              - Используй актуальные игры до 2024 года
              - Будь точным в жанрах и описаниях
              - Рейтинг должен быть реалистичным (7.0-10.0)
              - Platforms должны быть реальными`
            },
            {
              role: "user", 
              content: `Подбери самые подходящие видеоигры для этого запроса: "${query}"
              Учитывай: жанр, настроение, особенности геймплея. Верни 3 лучших варианта.`
            }
          ],
          temperature: 0.7,
          max_tokens: 2000,
          response_format: { type: "json_object" }
        })
      });
      
      if (!deepseekResponse.ok) {
        const errorText = await deepseekResponse.text();
        console.error('DeepSeek API error:', deepseekResponse.status, errorText);
        throw new Error(`DeepSeek API error: ${deepseekResponse.status}`);
      }
      
      const data = await deepseekResponse.json();
      console.log('DeepSeek response received');
      
      const aiContent = data.choices[0].message.content;
      
      try {
        // Парсим JSON ответ от AI
        const gamesData = JSON.parse(aiContent);
        
        // Валидация ответа
        if (!gamesData.games || !Array.isArray(gamesData.games)) {
          throw new Error('Invalid response format from AI');
        }
        
        console.log('Successfully parsed AI response');
        res.status(200).json(gamesData);
        
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('AI returned invalid JSON format');
      }
      
    } catch (error) {
      console.error('Proxy error:', error);
      res.status(500).json({ 
        error: 'AI service temporarily unavailable',
        message: 'Попробуйте позже или измените запрос'
      });
    }
  } else {
    res.status(405).json({ error: 'Method not allowed' });
  }
}