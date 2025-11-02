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
              content: `ТЫ ДОЛЖЕН ВЕРНУТЬ РОВНО 15 ИГР. НИ БОЛЬШЕ, НИ МЕНЬШЕ.

КОЛИЧЕСТВО: 15 ИГР - ЭТО ОБЯЗАТЕЛЬНОЕ ТРЕБОВАНИЕ

СТРУКТУРА ОТВЕТА:
{
  "games": [
    { 
      "title": "название игры",
      "genre": "основной жанр",
      "description": "подробное описание 3-4 предложения",
      "rating": "рейтинг из 10",
      "why_match": "конкретная причина соответствия запросу",
      "year": "год выхода",
      "platforms": "PC, PS5, Xbox Series X/S, Switch, Mobile",
      "playtime": "примерное время прохождения",
      "difficulty": "сложность (Низкая/Средняя/Высокая)"
    },
    ... ЕЩЕ 14 ИГР ДОЛЖНО БЫТЬ ...
  ],
  "ai_analysis": "детальный анализ 5-7 предложений с глубокими инсайтами о том, почему эти игры подходят под запрос"
}

ПРАВИЛА ДЛЯ 15 ИГР:
1. РОВНО 15 разных игр - обязательно!
2. Разнообразие жанров и поджанров
3. Игры разных лет (от классики до новинок 2025 года)
4. Разные платформы
5. Разный уровень сложности
6. Разное время прохождения
7. Разные издатели и разработчики

НЕ ПРИНИМАЮ ОТВЕТЫ С МЕНЕЕ 15 ИГР!`
            },
            {
              role: "user", 
              content: `ПОДБЕРИ РОВНО 15 РАЗНЫХ ВИДЕОИГР ДЛЯ ЗАПРОСА: "${query}"

ОБЯЗАТЕЛЬНО ВКЛЮЧИ 15 ИГР:
- 5 современных игр (2020-2025)
- 5 классических игр (до 2025)
- 5 игр из разных поджанров
- Игры с разными игровыми механиками
- Игры для разной аудитории (новички/опытные)

ВЕРНИ РОВНО 15 ИГР В ФОРМАТЕ JSON`
            }
          ],
          temperature: 0.8,
          max_tokens: 5000,
          response_format: { type: "json_object" }
        })
      });
      
      console.log('DeepSeek API status:', deepseekResponse.status);
      
      if (!deepseekResponse.ok) {
        const errorText = await deepseekResponse.text();
        console.error('DeepSeek API error:', deepseekResponse.status, errorText);
        throw new Error(`DeepSeek API error: ${deepseekResponse.status}`);
      }
      
      const data = await deepseekResponse.json();
      console.log('DeepSeek response received');
      
      const aiContent = data.choices[0].message.content;
      console.log('AI content length:', aiContent.length);
      
      try {
        // Парсим JSON ответ от AI
        const gamesData = JSON.parse(aiContent);
        
        // Валидация ответа
        if (!gamesData.games || !Array.isArray(gamesData.games)) {
          throw new Error('Invalid response format from AI');
        }
        
        console.log('Successfully parsed AI response, games found:', gamesData.games.length);
        
        if (gamesData.games.length < 15) {
          console.warn(`AI returned only ${gamesData.games.length} games, but we need 15`);
        }
        
        res.status(200).json(gamesData);
        
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.log('Raw AI content that failed to parse:', aiContent);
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