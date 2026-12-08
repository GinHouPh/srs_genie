import { KBArticle, KBSearchConfig } from '../../types/helpdesk';

function tokenize(text: string, stopwords: Set<string>): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stopwords.has(w));
}

function expandSynonyms(tokens: string[], synonyms: string[][]): Set<string> {
  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    for (const group of synonyms) {
      const lowerGroup = group.map((g) => g.toLowerCase());
      if (lowerGroup.includes(token)) {
        for (const syn of lowerGroup) expanded.add(syn);
      }
    }
  }
  return expanded;
}

export function searchKBArticles(
  query: string,
  articles: KBArticle[],
  config: KBSearchConfig
): KBArticle[] {
  const trimmed = query.trim();
  if (!trimmed) return articles;

  const stopwords = new Set(config.stopwords.map((s) => s.toLowerCase()));
  const rawTokens = tokenize(trimmed, stopwords);
  if (rawTokens.length === 0) return articles;

  const expandedTokens = expandSynonyms(rawTokens, config.synonyms);

  const scored = articles
    .map((article) => {
      const titleLower = article.title.toLowerCase();
      const contentLower = article.content.toLowerCase();
      let score = 0;

      for (const token of expandedTokens) {
        const isDirect = rawTokens.includes(token);
        const multiplier = isDirect ? 2 : 1;
        if (titleLower.includes(token)) score += 5 * multiplier;
        if (contentLower.includes(token)) score += 2 * multiplier;
      }

      return { article, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.article.weight - a.article.weight);

  return scored.map((s) => s.article);
}
