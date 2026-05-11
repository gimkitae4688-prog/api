export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { image, mediaType, note } = req.body;

  if (!image || !mediaType) {
    return res.status(400).json({ error: '이미지가 없습니다.' });
  }

  const prompt = `이 패션 레퍼런스 이미지를 분석해줘. 다음 JSON 형식으로만 응답해 (다른 텍스트 없이):
{
  "title": "시적인 한국어 제목 (10자 이내)",
  "tags": ["태그1","태그2","태그3","태그4"],
  "silhouette": "실루엣 설명 (10자 이내)",
  "mood": "무드 설명 (10자 이내)",
  "material": "소재 추정 (10자 이내)",
  "difficulty": "쉬움/중간/어려움 중 하나",
  "note": "bowl 브랜드 감성의 한 문장 코멘트 (30자 이내, 시적으로)"
}${note ? `\n\n추가 요청사항: ${note}` : ''}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: image }
            },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    const data = await response.json();
    const raw = data.content?.[0]?.text || '';
    const clean = raw.replace(/```json|```/g, '').trim();
    const result = JSON.parse(clean);

    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '분석 중 오류가 발생했습니다.' });
  }
}
