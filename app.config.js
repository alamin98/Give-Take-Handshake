// EXPO_BASE_URL is set by the GitHub Pages build, for example "/Give-Take-Handshake".
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL || '' } });
