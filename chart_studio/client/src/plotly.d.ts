declare module 'plotly.js-dist-min' {
  const Plotly: {
    newPlot: (
      root: HTMLElement | string,
      data: Array<Record<string, unknown>>,
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>,
    ) => Promise<HTMLElement>;
    react: (
      root: HTMLElement | string,
      data: Array<Record<string, unknown>>,
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>,
    ) => Promise<HTMLElement>;
    purge: (root: HTMLElement | string) => void;
    toImage: (
      root: HTMLElement | string,
      opts?: Record<string, unknown>,
    ) => Promise<string>;
  };
  export default Plotly;
}
