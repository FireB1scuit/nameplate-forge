import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type Part = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'toolbox-button': Part & { current: string };
      'toolbox-logo': Part & { tool: string };
    }
  }
}
