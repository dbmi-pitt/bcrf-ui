const THEME = {
  isLgScreen: () => window.innerWidth > 992,
  badge: {
    overflow: 99999,
  },
  colors: {
    plum: '#6B2C5D',
    pink: '#E4196D',
    navy: '#00354B',
    samples: '#2F5D6F',
    patients: '#6B2C5D',
  },
  chart: {
    ticks: {
      style: {
        ticks: { stroke: '#757575', size: 5 },
        tickLabels: {
          fontSize: 10,
          padding: 0,
          angle: 50,
          verticalAnchor: 'start',
          textAnchor: 'start',
        },
      },
    },
  },
};

export default THEME;
