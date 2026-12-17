declare module 'plotly.js-dist-min' {
  const Plotly: {
    newPlot: (
      root: HTMLElement | string,
      data: Record<string, unknown>[],
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<HTMLElement>;
    react: (
      root: HTMLElement | string,
      data: Record<string, unknown>[],
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<HTMLElement>;
    purge: (root: HTMLElement | string) => void;
    downloadImage: (
      root: HTMLElement | string,
      opts: {
        format: 'png' | 'svg' | 'jpeg' | 'webp';
        width?: number;
        height?: number;
        scale?: number;
        filename?: string;
      }
    ) => Promise<string>;
    Plots: {
      resize: (root: HTMLElement | string) => void;
    };
  };
  export default Plotly;
}
