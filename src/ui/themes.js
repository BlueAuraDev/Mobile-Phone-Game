/** Art directions. Midnight Candy is the default; the other three stay in Settings. */

export const THEMES = {
  midnight: {
    id: 'midnight',
    name: 'Midnight Candy',
    flowers: ['#ff4d6d', '#3d8bff', '#ffd23f', '#c56bff', '#2ee6a6'],
    board: '#121a33',
    tile: '#1a2444',
    tileEdge: '#2c3b66',
    ink: '#f7fbff',
    glow: '#7dffe0',
    gloss: true,
  },
  cottage: {
    id: 'cottage',
    name: 'Sunny Cottage',
    flowers: ['#e25b4c', '#3d7fd6', '#e0b03a', '#8b62c9', '#3f9a58'],
    board: '#f3d7a8',
    tile: '#fff6e4',
    tileEdge: '#e7c48a',
    ink: '#3d2a22',
    glow: '#fff1c2',
  },
  wash: {
    id: 'wash',
    name: 'Watercolour',
    flowers: ['#e0899a', '#7ea0c8', '#e2c27a', '#b39ad4', '#8fb59a'],
    board: '#efe4d8',
    tile: '#fbf7f2',
    tileEdge: '#e4d5c8',
    ink: '#4a4458',
    glow: '#f3e6f2',
  },
  jewel: {
    id: 'jewel',
    name: 'Jewel Night',
    flowers: ['#e23d5a', '#3d7dff', '#f0c14a', '#b56bff', '#2ecf9a'],
    board: '#24163c',
    tile: '#342252',
    tileEdge: '#c9a24a',
    ink: '#f8efe0',
    glow: '#ffe7a0',
  },
};

export function themeById(id) {
  return THEMES[id] || THEMES.midnight;
}
