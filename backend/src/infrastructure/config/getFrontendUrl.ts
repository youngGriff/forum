export const getFrontendUrl = () => {
  const frontendUrl = process.env.FRONTEND_URL?.trim();

  if (!frontendUrl) {
    throw new Error('FRONTEND_URL is required');
  }

  if (frontendUrl.includes(',')) {
    throw new Error('FRONTEND_URL must contain a single URL');
  }

  return frontendUrl.replace(/\/$/, '');
};
