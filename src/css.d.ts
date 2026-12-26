import 'react';

type CustomProperties = Record<`--${string}`, string | number | undefined>;

declare module 'react' {
  /** Autorise les variables CSS dans les styles en ligne. */
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- fusion voulue avec le type de React
  interface CSSProperties extends CustomProperties {}
}
