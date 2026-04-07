const mentionPattern = /(^|[\s(>])@([A-Za-z0-9_]{3,50})\b/g;

export const extractMentionUsernames = (content: string): string[] => {
  const usernames = new Set<string>();

  for (const match of content.matchAll(mentionPattern)) {
    const username = match[2];
    if (username) {
      usernames.add(username);
    }
  }

  return Array.from(usernames);
};
