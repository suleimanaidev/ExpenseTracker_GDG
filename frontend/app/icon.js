import { createElement } from 'react';
import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

// Dark-gold Ledger mark, generated as a 512x512 PNG so search engines
// pick up the real logo instead of a generic one.
export default function Icon() {
  return new ImageResponse(
    createElement(
      'div',
      {
        style: {
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#2b2d33',
          borderRadius: 128,
          color: '#FFC93C',
          fontSize: 340,
          fontWeight: 700,
          fontFamily: 'serif',
        },
      },
      'L',
    ),
    { ...size },
  );
}
