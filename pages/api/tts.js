// pages/api/tts.js
// Proxies TTS requests to ElevenLabs — API key never reaches the client

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { text } = req.body

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ error: 'Missing or invalid text' })
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'TTS service is not configured' })
  }

  // Hannah — Australian female voice
  const VOICE_ID = 'M7ya1YbaeFaPXljg9BpK'

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.80,
            style: 0.15,
            use_speaker_boost: true,
          },
        }),
      }
    )

    if (!upstream.ok) {
      const detail = await upstream.text()
      console.error('ElevenLabs error:', upstream.status, detail)
      return res.status(502).json({ error: 'Audio generation failed' })
    }

    const audioBuffer = await upstream.arrayBuffer()

    res.setHeader('Content-Type', 'audio/mpeg')
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable')
    res.status(200).send(Buffer.from(audioBuffer))

  } catch (err) {
    console.error('TTS proxy error:', err)
    res.status(500).json({ error: 'Unexpected error' })
  }
}
