// Estado de navegação compartilhado entre as telas (evita importações circulares).
export const app = {
  route: 'hoje',
  render: () => {},      // definido em main.js
  renderHeader: () => {} // definido em main.js
};
