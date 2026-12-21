export const filters = {
  "Technology": /technology|professional|security|cyber|computing/i,
  "Ideas": /ideas?|reflection|creative|thinking/i,
  "Philosophy": /philosoph|existential/i,
  "Human Behaviour": /behavio[u]?r|psycholog|human factor/i,
  "Emerging Trends": /emerging|trends?|quantum/i,
  "AI": /\bai\b|artificial intelligence|machine learning/i,
  "Books": /books?|literar/i,
  "Anime": /anime|manga/i,
  "History": /\bhistory\b|historical|civilisations?/i,
} as const;
export const editorialTopics=Object.keys(filters) as Array<keyof typeof filters>;
