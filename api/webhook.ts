import type { VercelRequest, VercelResponse } from '@vercel/node';
import axios from 'axios';
import Busboy from 'busboy';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const formData: any = {};
  
  try {
    // Vercel populates req.body for application/json and application/x-www-form-urlencoded
    // But since the user showed "Form(...)" in Python (FastAPI), it's likely multipart/form-data or x-www-form-urlencoded.
    
    if (req.headers['content-type']?.includes('multipart/form-data')) {
      await new Promise((resolve, reject) => {
        const busboy = Busboy({ headers: req.headers });
        busboy.on('field', (fieldname, val) => {
          formData[fieldname] = val;
        });
        busboy.on('finish', resolve);
        busboy.on('error', reject);
        (req as any).pipe(busboy);
      });
    } else {
      // Fallback for x-www-form-urlencoded which Vercel usually handles
      Object.assign(formData, req.body);
    }

    const { uuid, camera_name, date, camera_id, timezone } = formData;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!botToken || !chatId) {
       console.error('Missing Telegram Credentials');
       return res.status(500).json({ error: 'Server configuration error' });
    }

    const message = `🚨 *Pinnakl AI Gen Detection Alert* 🚨\n\n` +
      `*Camera Name:* ${camera_name || 'N/A'}\n` +
      `*Camera ID:* ${camera_id || 'N/A'}\n` +
      `*Date:* ${date || 'N/A'}\n` +
      `*Timezone:* ${timezone || 'N/A'}\n` +
      `*UUID:* ${uuid || 'N/A'}`;

    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;

    const response = await axios.post(telegramUrl, {
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown'
    });

    return res.status(200).json({ 
      success: true, 
      telegram_response: response.data 
    });

  } catch (error: any) {
    console.error('Error processing webhook:', error.response?.data || error.message);
    return res.status(500).json({ 
      success: false, 
      error: error.message,
      details: error.response?.data
    });
  }
}
