import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non autorisée' });
    return;
  }

  try {
    const { email } = req.body || {};

    if (!email) {
      res.status(400).json({ error: 'Email manquant' });
      return;
    }

    const token = crypto.randomBytes(16).toString('hex');
    console.log(`Token généré pour ${email}: ${token}`);

    res.status(200).json({ token });
  } catch (err) {
    console.error('Erreur interne :', err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
}
