import { VercelRequest, VercelResponse } from '@vercel/node';

const tokenUsage: Record<string, number> = {};
const tokens: Record<string, string> = {}; // Pour l'instant stocke les tokens générés

function justifyText(text: string, lineWidth: number): string {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let lineWords: string[] = [];
    let lineLen = 0;

    for (const word of words) {
        if (lineLen + word.length + lineWords.length > lineWidth) {
            const spacesToAdd = lineWidth - lineLen;
            const gaps = lineWords.length - 1 || 1;
            const spaces = Array(gaps).fill(Math.floor(spacesToAdd / gaps));
            let extraSpaces = spacesToAdd % gaps;

            let line = '';
            for (let i = 0; i < lineWords.length; i++) {
                line += lineWords[i];
                if (i < spaces.length) {
                    line += ' '.repeat(spaces[i] + (extraSpaces > 0 ? 1 : 0));
                    if (extraSpaces > 0) extraSpaces--;
                }
            }

            lines.push(line);
            lineWords = [];
            lineLen = 0;
        }

        lineWords.push(word);
        lineLen += word.length;
    }

    if (lineWords.length > 0) lines.push(lineWords.join(' '));

    return lines.join('\n');
}

export default function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });

    const authHeader = req.headers['authorization']?.toString();
    const token = authHeader?.replace('Bearer ', '');
    if (!token || !Object.values(tokens).includes(token)) return res.status(401).json({ error: 'Token invalide ou manquant' });

    const text = req.body?.toString();
    if (!text) return res.status(400).json({ error: 'Texte manquant' });

    const wordCount = text.split(/\s+/).length;
    if ((tokenUsage[token] ?? 0) + wordCount > 80000) return res.status(402).json({ error: 'Limite de mots dépassée' });

    tokenUsage[token] = (tokenUsage[token] ?? 0) + wordCount;
    const justified = justifyText(text, 80);

    res.status(200).send(justified);
}
