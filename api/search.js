export default async function handler(req, res) {
  // Разрешаем CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method === 'POST') {
    const { query } = req.body;
    
    console.log('API received query:', query);
    
    const games = [
      {
        title: "Stardew Valley",
        genre: "Фермерская RPG",
        description: "Расслабляющая игра о жизни в деревне. Выращивайте растения, ухаживайте за животными и общайтесь с жителями города.",
        rating: "9.5",
        why_match: "Идеально для расслабления и снятия стресса",
        year: "2016",
        platforms: "PC, PS4, Xbox, Switch, Mobile"
      },
      {
        title: "Animal Crossing: New Horizons",
        genre: "Социальный симулятор", 
        description: "Создайте свой идеальный остров, ловите рыбу, собирайте насекомых и общайтесь с милыми животными.",
        rating: "9.0",
        why_match: "Медленный темп и умиротворяющая атмосфера",
        year: "2020",
        platforms: "Nintendo Switch"
      }
    ];

    return res.status(200).json({
      games: games,
      ai_analysis: `На основе вашего запроса "${query}" я подобрала спокойные и расслабляющие игры для снятия стресса.`
    });
  }

  // Если метод не POST
  return res.status(404).json({ error: 'Not found - use POST method' });
}